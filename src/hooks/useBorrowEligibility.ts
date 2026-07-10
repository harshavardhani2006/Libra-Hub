import { supabase } from '@/lib/supabase';
import type { BorrowEligibilityResult } from '@/types/database.types';

const ELIGIBILITY_MESSAGES: Record<BorrowEligibilityResult, string> = {
  eligible: '',
  unavailable: 'This book is currently unavailable. You can reserve it instead.',
  max_borrows: "You've reached the maximum of 3 borrowed books. Return a book first.",
  has_overdue: 'You have overdue books. Please return them before making new requests.',
  has_unpaid_fines: 'You have an unpaid late fine on your account. Please clear it before borrowing again.',
  duplicate_request: 'You already have a pending request for this book.',
  already_holding: 'You are currently borrowing this book.',
  book_not_found: 'Book not found.',
};

export interface EligibilityCheckResult {
  result: BorrowEligibilityResult;
  message: string;
  eligible: boolean;
}

/**
 * Calls the check_borrow_eligibility RPC and returns a structured result.
 */
export async function checkBorrowEligibility(
  studentId: string,
  bookId: string,
): Promise<EligibilityCheckResult> {
  const { data, error } = await supabase.rpc('check_borrow_eligibility', {
    p_student_id: studentId,
    p_book_id: bookId,
  });

  if (error) {
    return { result: 'book_not_found', message: error.message, eligible: false };
  }

  const result = (data as BorrowEligibilityResult) ?? 'book_not_found';
  return {
    result,
    message: ELIGIBILITY_MESSAGES[result] ?? 'Unknown eligibility error.',
    eligible: result === 'eligible',
  };
}
