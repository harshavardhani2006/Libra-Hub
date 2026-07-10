import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Users, Clock, CheckCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { submitReservation, getQueuePosition } from '@/services/reservationService';
import type { Book } from '@/types/database.types';

interface ReserveConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  book: Book;
}

export function ReserveConfirmModal({ isOpen, onClose, book }: ReserveConfirmModalProps) {
  const { success: toastSuccess, error: toastError } = useToast();
  const queryClient = useQueryClient();
  const [queuePos, setQueuePos] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Fetch live queue position when modal opens, and reset submitted state
  useEffect(() => {
    if (!isOpen) return;
    setSubmitted(false);
    getQueuePosition(book.id).then(setQueuePos);
  }, [isOpen, book.id]);

  const mutation = useMutation({
    mutationFn: () => submitReservation(book.id),
    onSuccess: ({ queuePosition }) => {
      setSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ['book-action-state', book.id] });
      queryClient.invalidateQueries({ queryKey: ['student-stats'], exact: false });
      toastSuccess(`Reserved! You are #${queuePosition} in the queue.`);
      setTimeout(() => {
        onClose();
        setSubmitted(false);
      }, 1500);
    },
    onError: (error: Error) => {
      toastError(error.message || 'Failed to submit reservation');
    },
  });

  return (
    <Modal open={isOpen} onClose={onClose} title="Reserve This Book">
      <div className="space-y-4">
        {/* Book info */}
        <div className="flex gap-3 p-3.5 rounded-lg bg-neutral-50 dark:bg-slate-800">
          <div className="w-12 h-18 shrink-0 rounded bg-neutral-100 dark:bg-slate-700 overflow-hidden" style={{ height: '72px', width: '50px' }}>
            {book.cover_image ? (
              <img src={book.cover_image} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <BookOpen size={18} className="text-neutral-300 dark:text-slate-500" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-body-md text-neutral-900 dark:text-slate-100 line-clamp-2 mb-0.5">
              {book.title}
            </p>
            <p className="text-body-sm text-neutral-500 dark:text-slate-400">{book.author}</p>
          </div>
        </div>

        {/* Availability */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-neutral-50 dark:bg-slate-800 text-center">
            <p className="text-caption text-neutral-400 dark:text-slate-500 mb-1">Availability</p>
            <p className="font-semibold text-body-md text-neutral-900 dark:text-slate-100">
              0 / {book.total_copies} copies
            </p>
          </div>
          <div className="p-3 rounded-lg bg-primary-50 dark:bg-primary-950 text-center">
            <p className="text-caption text-primary-600 dark:text-primary-400 mb-1">Your Position</p>
            <p className="font-bold text-heading-md text-primary-700 dark:text-primary-300">
              {queuePos === null ? '…' : `#${queuePos}`}
            </p>
          </div>
        </div>

        {/* Info */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-body-sm text-neutral-600 dark:text-slate-300">
            <Users size={15} className="text-primary-500 shrink-0" />
            <span>Reservations are handled in FIFO order (first come, first served).</span>
          </div>
          <div className="flex items-center gap-2 text-body-sm text-neutral-600 dark:text-slate-300">
            <Clock size={15} className="text-amber-500 shrink-0" />
            <span>Once the book is available, you'll have <strong>48 hours</strong> to borrow it.</span>
          </div>
          <div className="flex items-center gap-2 text-body-sm text-neutral-600 dark:text-slate-300">
            <CheckCircle size={15} className="text-success-500 shrink-0" />
            <span>You'll receive a notification when it's your turn.</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            variant="secondary"
            onClick={onClose}
            className="flex-1"
            disabled={mutation.isPending || submitted}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => mutation.mutate()}
            className="flex-1"
            disabled={mutation.isPending || submitted}
          >
            {mutation.isPending ? (
              <>
                <Spinner size="sm" />
                Reserving...
              </>
            ) : submitted ? (
              <>
                <CheckCircle size={18} />
                Reserved!
              </>
            ) : (
              'Confirm Reservation'
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
