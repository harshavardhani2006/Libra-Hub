import { supabase } from '@/lib/supabase';

/**
 * Student submits a return request — changes status to return_requested and notifies librarian.
 */
export async function submitReturnRequest(transactionId: string, bookTitle: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('borrow_transactions')
    .update({ status: 'return_requested' })
    .eq('id', transactionId);

  if (error) throw new Error(error.message);

  // Notify librarian
  const { data: librarian } = await supabase
    .from('profiles')
    .select('id')
    .eq('role', 'librarian')
    .limit(1)
    .maybeSingle();

  if (librarian) {
    await supabase.from('notifications').insert({
      user_id: librarian.id,
      title: 'Return Request',
      description: `A student has submitted a return request for "${bookTitle}".`,
      type: 'new_return_request',
    });
  }
}

export interface ConfirmReturnResult {
  /** Fine amount in ₹ (0 means returned on time) */
  fineAmount: number;
}

/**
 * Librarian sends a fine payment reminder notification to the student via RPC.
 * Only called for overdue return requests.
 */
export async function notifyFinePayment(
  _transactionId: string,
  studentId: string,
  bookTitle: string,
  fineAmount: number
): Promise<void> {
  const { error } = await supabase.rpc('notify_fine_payment', {
    p_student_id:  studentId,
    p_book_title:  bookTitle,
    p_fine_amount: fineAmount,
  });
  if (error) throw new Error(error.message);
}

/**
 * Librarian marks the fine as paid (cash collected at counter),
 * then confirms the return — all in one action.
 */
export async function markFinePaidAndConfirm(transactionId: string): Promise<ConfirmReturnResult> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Mark fine as paid first
  const { error: fineErr } = await supabase
    .from('borrow_transactions')
    .update({ fine_paid: true })
    .eq('id', transactionId);
  if (fineErr) throw new Error(fineErr.message);

  // Then confirm return (RPC handles notification + inventory + badges)
  const { data, error } = await supabase.rpc('confirm_return', {
    p_transaction_id: transactionId,
    p_librarian_id: user.id,
  });
  if (error) throw new Error(error.message);

  return { fineAmount: Number(data ?? 0) };
}

/**
 * Librarian confirms return.
 * The DB function calculates ₹5/day fine, stores it on the transaction,
 * notifies the student, and returns the fine amount.
 */
export async function confirmReturn(transactionId: string): Promise<ConfirmReturnResult> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase.rpc('confirm_return', {
    p_transaction_id: transactionId,
    p_librarian_id: user.id,
  });

  if (error) throw new Error(error.message);

  return { fineAmount: Number(data ?? 0) };
}
