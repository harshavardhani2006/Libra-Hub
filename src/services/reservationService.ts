import { supabase } from '@/lib/supabase';

/**
 * Get the next queue position for a book (MAX current position + 1).
 */
export async function getQueuePosition(bookId: string): Promise<number> {
  const { data } = await supabase
    .from('reservations')
    .select('queue_position')
    .eq('book_id', bookId)
    .in('status', ['waiting', 'available'])
    .order('queue_position', { ascending: false })
    .limit(1)
    .maybeSingle();

  return (data?.queue_position ?? 0) + 1;
}

/**
 * Submit a reservation for an unavailable book.
 */
export async function submitReservation(bookId: string): Promise<{ queuePosition: number }> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const nextPosition = await getQueuePosition(bookId);

  const { error: insertError } = await supabase.from('reservations').insert({
    student_id: user.id,
    book_id: bookId,
    queue_position: nextPosition,
    status: 'waiting',
  });

  if (insertError) throw new Error(insertError.message);

  // Confirmation notification
  const { error: notifError } = await supabase.from('notifications').insert({
    user_id: user.id,
    title: 'Reservation Confirmed',
    description: `You are #${nextPosition} in the queue. We'll notify you when the book becomes available.`,
    type: 'reservation_confirmed',
  });

  if (notifError) {
    // notification is non-critical — reservation was still created
  }

  return { queuePosition: nextPosition };
}

/**
 * Cancel an active reservation and recalculate queue positions.
 */
export async function cancelReservation(
  reservationId: string,
  bookId: string,
  position: number,
): Promise<void> {
  const { error } = await supabase
    .from('reservations')
    .update({ status: 'cancelled' })
    .eq('id', reservationId);

  if (error) throw new Error(error.message);

  const { error: rpcError } = await supabase.rpc('recalculate_queue_positions', {
    p_book_id: bookId,
    p_cancelled_position: position,
  });

  if (rpcError) {
    // queue recalculation is non-critical — cancellation already succeeded
    throw new Error(rpcError.message);
  }
}
