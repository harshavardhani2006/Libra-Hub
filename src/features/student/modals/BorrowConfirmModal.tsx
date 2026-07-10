import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, BookOpen } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { submitBorrowRequest } from '@/services/borrowService';
import { formatDate, addDays } from '@/lib/dateUtils';
import type { Book } from '@/types/database.types';

interface BorrowConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  book: Book;
}

export function BorrowConfirmModal({ isOpen, onClose, book }: BorrowConfirmModalProps) {
  const { success: toastSuccess, error: toastError } = useToast();
  const queryClient = useQueryClient();
  const [submitted, setSubmitted] = useState(false);

  // Reset state every time the modal opens for a fresh borrow
  useEffect(() => {
    if (isOpen) {
      setSubmitted(false);
    }
  }, [isOpen]);

  const mutation = useMutation({
    mutationFn: () => submitBorrowRequest(book.id),
    onSuccess: () => {
      setSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ['book-action-state', book.id] });
      queryClient.invalidateQueries({ queryKey: ['student-stats'] });
      queryClient.invalidateQueries({ queryKey: ['borrow-requests'] });
      toastSuccess('Borrow request submitted successfully!');
      setTimeout(() => {
        onClose();
        setSubmitted(false);
      }, 1500);
    },
    onError: (error: Error) => {
      toastError(error.message || 'Failed to submit request');
    },
  });

  const estimatedDueDate = formatDate(addDays(new Date(), 14));

  return (
    <Modal open={isOpen} onClose={onClose} title="Confirm Borrow Request">
      <div className="space-y-4">
        {/* Book info */}
        <div className="flex gap-4 p-4 rounded-lg bg-neutral-50 dark:bg-slate-800">
          <div className="w-14 h-20 shrink-0 rounded bg-neutral-100 dark:bg-slate-700 overflow-hidden">
            {book.cover_image ? (
              <img src={book.cover_image} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <BookOpen size={20} className="text-neutral-300 dark:text-slate-500" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-body-md text-neutral-900 dark:text-slate-100 line-clamp-2 mb-1">
              {book.title}
            </p>
            <p className="text-body-sm text-neutral-500 dark:text-slate-400">{book.author}</p>
          </div>
        </div>

        {/* Eligibility checks */}
        <div className="space-y-1.5">
          {[
            'You have available borrow slots',
            'No overdue books',
            'No duplicate pending requests',
          ].map(msg => (
            <div key={msg} className="flex items-center gap-2 text-body-sm text-success-600 dark:text-success-400">
              <CheckCircle size={15} />
              <span>{msg}</span>
            </div>
          ))}
        </div>

        {/* Borrow period info */}
        <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-slate-600 bg-neutral-50 dark:bg-slate-800">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-body-sm font-medium text-neutral-700 dark:text-slate-200">Borrow Period</span>
            <span className="text-body-sm font-semibold text-primary-600 dark:text-primary-400">14 days</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-body-sm text-neutral-500 dark:text-slate-400">Estimated Due Date</span>
            <span className="text-body-sm font-medium text-neutral-900 dark:text-slate-100">{estimatedDueDate}</span>
          </div>
        </div>

        <p className="text-body-sm text-neutral-500 dark:text-slate-400 text-center leading-relaxed">
          Your request will be reviewed by the librarian. You'll be notified once approved.
        </p>

        {/* Actions — always visible */}
        <div className="flex gap-3 pt-1">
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
              <><Spinner size="sm" />Submitting…</>
            ) : submitted ? (
              <><CheckCircle size={16} />Submitted!</>
            ) : (
              'Confirm Request'
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
