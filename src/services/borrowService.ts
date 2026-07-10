import { supabase } from '@/lib/supabase';

/**
 * Submit a new borrow request for the signed-in student.
 */
export async function submitBorrowRequest(bookId: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('borrow_requests')
    .insert({ student_id: user.id, book_id: bookId });

  if (error) throw new Error(error.message);

  // Notify the librarian about the new borrow request
  const [{ data: librarian }, { data: student }, { data: book }] = await Promise.all([
    supabase.from('profiles').select('id').eq('role', 'librarian').limit(1).maybeSingle(),
    supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
    supabase.from('books').select('title').eq('id', bookId).maybeSingle(),
  ]);

  if (librarian) {
    await supabase.from('notifications').insert({
      user_id: librarian.id,
      title: 'New Borrow Request',
      description: `${student?.full_name ?? 'A student'} has requested to borrow "${book?.title ?? 'a book'}".`,
      type: 'new_borrow_request',
    });
  }
}

/**
 * Cancel a pending borrow request (student can only cancel their own pending requests).
 */
export async function cancelBorrowRequest(requestId: string): Promise<void> {
  const { error } = await supabase
    .from('borrow_requests')
    .update({ status: 'cancelled' })
    .eq('id', requestId)
    .eq('status', 'pending');

  if (error) throw new Error(error.message);
}

/**
 * Approve a borrow request (librarian only) — atomic DB function.
 */
export async function approveBorrowRequest(requestId: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase.rpc('approve_borrow_request', {
    p_request_id: requestId,
    p_librarian_id: user.id,
  });

  if (error) throw new Error(error.message);
}

/**
 * Reject a borrow request (librarian only) with optional reason.
 */
export async function rejectBorrowRequest(requestId: string, reason?: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase.rpc('reject_borrow_request', {
    p_request_id: requestId,
    p_librarian_id: user.id,
    p_reason: reason ?? null,
  });

  if (error) throw new Error(error.message);
}
