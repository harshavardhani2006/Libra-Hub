import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

export type ActionState =
  | 'borrow'    // available_copies > 0, no conflicts
  | 'reserve'   // available_copies = 0, no active reservation
  | 'pending'   // student has a pending borrow request
  | 'borrowed'  // student currently holds this book
  | 'reserved'  // student has an active reservation (show queue position)
  | 'loading'
  | 'unauthenticated';

export interface BookActionState {
  state: ActionState;
  queuePosition?: number;
  reservationId?: string;
  requestId?: string;
  transactionId?: string;
  isLoading: boolean;
}

/**
 * Determines the correct action button state for a student on a given book.
 * Queries: borrow_requests, borrow_transactions, reservations, book.available_copies.
 */
export function useBookActionState(bookId: string, availableCopies: number): BookActionState {
  const { user, profile } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['book-action-state', bookId, user?.id],
    queryFn: async () => {
      if (!user) return null;

      const [requestRes, transactionRes, reservationRes] = await Promise.all([
        // Pending borrow request
        supabase
          .from('borrow_requests')
          .select('id, status')
          .eq('student_id', user.id)
          .eq('book_id', bookId)
          .eq('status', 'pending')
          .maybeSingle(),

        // Active transaction (active / overdue / renewal_requested / return_requested)
        supabase
          .from('borrow_transactions')
          .select('id, status')
          .eq('student_id', user.id)
          .eq('book_id', bookId)
          .in('status', ['active', 'renewal_requested', 'overdue', 'return_requested'])
          .maybeSingle(),

        // Active reservation (waiting / available)
        supabase
          .from('reservations')
          .select('id, status, queue_position')
          .eq('student_id', user.id)
          .eq('book_id', bookId)
          .in('status', ['waiting', 'available'])
          .maybeSingle(),
      ]);

      return {
        pendingRequest: requestRes.data,
        activeTransaction: transactionRes.data,
        activeReservation: reservationRes.data,
      };
    },
    enabled: !!user && profile?.role === 'student',
    staleTime: 30_000,
  });

  if (!user || profile?.role !== 'student') {
    return { state: 'unauthenticated', isLoading: false };
  }

  if (isLoading) return { state: 'loading', isLoading: true };

  if (!data) return { state: availableCopies > 0 ? 'borrow' : 'reserve', isLoading: false };

  const { pendingRequest, activeTransaction, activeReservation } = data;

  if (activeTransaction) {
    return {
      state: 'borrowed',
      transactionId: activeTransaction.id,
      isLoading: false,
    };
  }

  if (pendingRequest) {
    return {
      state: 'pending',
      requestId: pendingRequest.id,
      isLoading: false,
    };
  }

  if (activeReservation) {
    return {
      state: 'reserved',
      queuePosition: activeReservation.queue_position,
      reservationId: activeReservation.id,
      isLoading: false,
    };
  }

  return {
    state: availableCopies > 0 ? 'borrow' : 'reserve',
    isLoading: false,
  };
}
