import { supabase } from '@/lib/supabase';
import { addDays } from '@/lib/dateUtils';

/**
 * Submit a renewal request for an active borrow transaction.
 */
export async function submitRenewalRequest(transactionId: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Fetch transaction to get book_id and current due_date
  const { data: tx, error: txError } = await supabase
    .from('borrow_transactions')
    .select('book_id, due_date, student_id')
    .eq('id', transactionId)
    .single();

  if (txError || !tx) throw new Error('Transaction not found');

  const newDueDate = addDays(new Date(tx.due_date), 7).toISOString();

  const { error: insertError } = await supabase.from('renewal_requests').insert({
    student_id: user.id,
    book_id: tx.book_id,
    transaction_id: transactionId,
    current_due_date: tx.due_date,
    new_due_date: newDueDate,
  });

  if (insertError) throw new Error(insertError.message);

  // Update transaction to renewal_requested
  const { error: updateError } = await supabase
    .from('borrow_transactions')
    .update({ status: 'renewal_requested' })
    .eq('id', transactionId);

  if (updateError) throw new Error(updateError.message);

  // Notify librarian (first librarian in system)
  const { data: librarian } = await supabase
    .from('profiles')
    .select('id')
    .eq('role', 'librarian')
    .limit(1)
    .maybeSingle();

  if (librarian) {
    await supabase.from('notifications').insert({
      user_id: librarian.id,
      title: 'New Renewal Request',
      description: 'A student has requested a renewal.',
      type: 'new_renewal_request',
    });
  }
}

/**
 * Approve a renewal request (librarian only) — atomic DB function.
 */
export async function approveRenewal(renewalId: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase.rpc('approve_renewal', {
    p_renewal_id: renewalId,
    p_librarian_id: user.id,
  });

  if (error) throw new Error(error.message);
}

/**
 * Reject a renewal request (librarian only) with optional reason.
 */
export async function rejectRenewal(renewalId: string, reason?: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase.rpc('reject_renewal', {
    p_renewal_id: renewalId,
    p_librarian_id: user.id,
    p_reason: reason ?? null,
  });

  if (error) throw new Error(error.message);
}
