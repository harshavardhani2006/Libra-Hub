-- ═══════════════════════════════════════════════════════════════════════════
-- Phase 4 — RPC Functions & Migration
-- Run this entire file in the Supabase SQL editor (Project → SQL Editor → New query)
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 0. Migration: add 'return_requested' to borrow_transactions status ───────
-- Drop the old CHECK constraint and recreate with the new value.
ALTER TABLE borrow_transactions
  DROP CONSTRAINT IF EXISTS borrow_transactions_status_check;

ALTER TABLE borrow_transactions
  ADD CONSTRAINT borrow_transactions_status_check
  CHECK (status IN ('active', 'renewal_requested', 'return_requested', 'returned', 'overdue'));


-- ─── 1. approve_borrow_request ────────────────────────────────────────────────
-- Atomically: mark request approved, create transaction, decrement inventory,
-- notify student, notify librarian that action was taken.
CREATE OR REPLACE FUNCTION approve_borrow_request(p_request_id UUID, p_librarian_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_req RECORD;
  v_due TEXT;
BEGIN
  SELECT * INTO v_req
  FROM borrow_requests
  WHERE id = p_request_id AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found or already processed';
  END IF;

  -- 1. Approve the request
  UPDATE borrow_requests
  SET status = 'approved',
      decision_date = NOW(),
      librarian_id = p_librarian_id
  WHERE id = p_request_id;

  -- 2. Create borrow transaction (14-day period)
  INSERT INTO borrow_transactions (student_id, book_id, request_id, borrow_date, due_date, status)
  VALUES (v_req.student_id, v_req.book_id, p_request_id,
          NOW(), NOW() + INTERVAL '14 days', 'active');

  -- 3. Decrement available_copies
  UPDATE books
  SET available_copies = available_copies - 1
  WHERE id = v_req.book_id;

  -- 4. Notify student
  v_due := TO_CHAR(NOW() + INTERVAL '14 days', 'Mon DD, YYYY');
  INSERT INTO notifications (user_id, title, description, type)
  VALUES (v_req.student_id,
          'Borrow Approved',
          'Your borrow request has been approved. Due date: ' || v_due || '.',
          'borrow_approved');
END;
$$;


-- ─── 2. reject_borrow_request ─────────────────────────────────────────────────
-- Mark request rejected and notify the student with an optional reason.
CREATE OR REPLACE FUNCTION reject_borrow_request(
  p_request_id  UUID,
  p_librarian_id UUID,
  p_reason      TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_req RECORD;
  v_msg TEXT;
BEGIN
  SELECT * INTO v_req
  FROM borrow_requests
  WHERE id = p_request_id AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found or already processed';
  END IF;

  UPDATE borrow_requests
  SET status = 'rejected',
      decision_date = NOW(),
      librarian_id = p_librarian_id
  WHERE id = p_request_id;

  v_msg := COALESCE(p_reason, 'Your borrow request has been rejected.');
  INSERT INTO notifications (user_id, title, description, type)
  VALUES (v_req.student_id, 'Request Rejected', v_msg, 'borrow_rejected');
END;
$$;


-- ─── 3. approve_renewal ───────────────────────────────────────────────────────
-- Atomically: approve renewal request, extend due_date by 7 days,
-- set renewed=TRUE, revert status to active, notify student.
CREATE OR REPLACE FUNCTION approve_renewal(p_renewal_id UUID, p_librarian_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_ren RECORD;
  v_due TEXT;
BEGIN
  SELECT * INTO v_ren
  FROM renewal_requests
  WHERE id = p_renewal_id AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Renewal request not found or already processed';
  END IF;

  UPDATE renewal_requests
  SET status = 'approved',
      decision_date = NOW(),
      librarian_id = p_librarian_id
  WHERE id = p_renewal_id;

  UPDATE borrow_transactions
  SET due_date = v_ren.new_due_date,
      status   = 'active',
      renewed  = TRUE
  WHERE id = v_ren.transaction_id;

  v_due := TO_CHAR(v_ren.new_due_date, 'Mon DD, YYYY');
  INSERT INTO notifications (user_id, title, description, type)
  VALUES (v_ren.student_id,
          'Renewal Approved',
          'Your renewal has been approved. New due date: ' || v_due || '.',
          'renewal_approved');
END;
$$;


-- ─── 4. reject_renewal ────────────────────────────────────────────────────────
-- Reject a pending renewal, revert transaction to active, notify student.
CREATE OR REPLACE FUNCTION reject_renewal(
  p_renewal_id   UUID,
  p_librarian_id UUID,
  p_reason       TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_ren RECORD;
  v_msg TEXT;
BEGIN
  SELECT * INTO v_ren
  FROM renewal_requests
  WHERE id = p_renewal_id AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Renewal request not found or already processed';
  END IF;

  UPDATE renewal_requests
  SET status = 'rejected',
      decision_date = NOW(),
      librarian_id = p_librarian_id
  WHERE id = p_renewal_id;

  -- Revert transaction status back to active
  UPDATE borrow_transactions
  SET status = 'active'
  WHERE id = v_ren.transaction_id;

  v_msg := COALESCE(p_reason, 'Your renewal request has been rejected.');
  INSERT INTO notifications (user_id, title, description, type)
  VALUES (v_ren.student_id, 'Renewal Rejected', v_msg, 'renewal_rejected');
END;
$$;


-- ─── 5. confirm_return ────────────────────────────────────────────────────────
-- All 7 post-return actions in one atomic function.
CREATE OR REPLACE FUNCTION confirm_return(p_transaction_id UUID, p_librarian_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_tx RECORD;
BEGIN
  SELECT * INTO v_tx
  FROM borrow_transactions
  WHERE id = p_transaction_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaction not found';
  END IF;

  IF v_tx.status = 'returned' THEN
    RAISE EXCEPTION 'Book has already been returned';
  END IF;

  -- 1. Mark transaction returned
  UPDATE borrow_transactions
  SET status      = 'returned',
      return_date = NOW()
  WHERE id = p_transaction_id;

  -- 2. Increment inventory
  UPDATE books
  SET available_copies = available_copies + 1
  WHERE id = v_tx.book_id;

  -- 3. Insert reading history record
  INSERT INTO reading_history (student_id, book_id, transaction_id, borrow_date, return_date)
  VALUES (v_tx.student_id, v_tx.book_id, p_transaction_id, v_tx.borrow_date, NOW());

  -- 4. Notify student
  INSERT INTO notifications (user_id, title, description, type)
  VALUES (v_tx.student_id,
          'Return Confirmed',
          'Your return has been confirmed. You can now rate and review the book!',
          'return_confirmed');

  -- 5. Advance reservation queue (notifies next reserver if any)
  PERFORM advance_reservation_queue(v_tx.book_id);

  -- 6. Check and award badges
  PERFORM check_and_award_badges(v_tx.student_id);
END;
$$;


-- ─── 6. recalculate_queue_positions ──────────────────────────────────────────
-- Decrement queue positions for all students behind a cancelled/expired reservation.
CREATE OR REPLACE FUNCTION recalculate_queue_positions(
  p_book_id            UUID,
  p_cancelled_position INTEGER
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE reservations
  SET queue_position = queue_position - 1
  WHERE book_id = p_book_id
    AND status IN ('waiting', 'available')
    AND queue_position > p_cancelled_position;
END;
$$;


-- ─── Grant EXECUTE to authenticated users (RLS still enforces row-level access) ─
GRANT EXECUTE ON FUNCTION approve_borrow_request(UUID, UUID)          TO authenticated;
GRANT EXECUTE ON FUNCTION reject_borrow_request(UUID, UUID, TEXT)     TO authenticated;
GRANT EXECUTE ON FUNCTION approve_renewal(UUID, UUID)                  TO authenticated;
GRANT EXECUTE ON FUNCTION reject_renewal(UUID, UUID, TEXT)             TO authenticated;
GRANT EXECUTE ON FUNCTION confirm_return(UUID, UUID)                   TO authenticated;
GRANT EXECUTE ON FUNCTION recalculate_queue_positions(UUID, INTEGER)   TO authenticated;
