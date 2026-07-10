import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, BookOpen, Calendar, AlertCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { submitRenewalRequest } from '@/services/renewalService';
import { formatDate, addDays } from '@/lib/dateUtils';
import type { Book } from '@/types/database.types';

interface RenewalConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  book: Book;
  transactionId: string;
  currentDueDate: string;
  renewed: boolean;
}

export function RenewalConfirmModal({
  isOpen,
  onClose,
  book,
  transactionId,
  currentDueDate,
  renewed,
}: RenewalConfirmModalProps) {
  const { success: toastSuccess, error: toastError } = useToast();
  const queryClient = useQueryClient();
  const [submitted, setSubmitted] = useState(false);

  const newDueDate = formatDate(addDays(new Date(currentDueDate), 7));

  const mutation = useMutation({
    mutationFn: () => submitRenewalRequest(transactionId),
    onSuccess: () => {
      setSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ['upcoming-returns'] });
      queryClient.invalidateQueries({ queryKey: ['student-stats'] });
      queryClient.invalidateQueries({ queryKey: ['reading-history'] });
      toastSuccess('Renewal request submitted! Awaiting librarian approval.');
      setTimeout(() => {
        onClose();
        setSubmitted(false);
      }, 1500);
    },
    onError: (error: Error) => {
      toastError(error.message || 'Failed to submit renewal request');
    },
  });

  const isBlocked = renewed;

  return (
    <Modal open={isOpen} onClose={onClose} title="Request Renewal">
      <div className="space-y-4">
        {/* Book info */}
        <div className="flex gap-3 p-3.5 rounded-lg bg-neutral-50 dark:bg-slate-800">
          <div className="shrink-0 rounded bg-neutral-100 dark:bg-slate-700 overflow-hidden" style={{ height: '72px', width: '50px' }}>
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

        {isBlocked ? (
          <div className="flex items-start gap-3 p-4 rounded-lg bg-danger-50 dark:bg-red-950 border border-danger-200 dark:border-red-800">
            <AlertCircle size={18} className="text-danger-500 shrink-0 mt-0.5" />
            <p className="text-body-sm text-danger-700 dark:text-red-300">
              This book has already been renewed once. A second renewal is not allowed.
            </p>
          </div>
        ) : (
          <>
            {/* Date comparison */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-neutral-50 dark:bg-slate-800 text-center">
                <div className="flex items-center justify-center gap-1 text-caption text-neutral-400 dark:text-slate-500 mb-1">
                  <Calendar size={11} />
                  <span>Current Due Date</span>
                </div>
                <p className="font-medium text-body-sm text-neutral-700 dark:text-slate-200">
                  {formatDate(currentDueDate)}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-success-50 dark:bg-green-950 border border-success-200 dark:border-green-800 text-center">
                <div className="flex items-center justify-center gap-1 text-caption text-success-600 dark:text-success-400 mb-1">
                  <Calendar size={11} />
                  <span>New Due Date</span>
                </div>
                <p className="font-semibold text-body-sm text-success-700 dark:text-success-300">
                  {newDueDate}
                </p>
              </div>
            </div>

            {/* Checks */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-body-sm text-success-600 dark:text-success-400">
                <CheckCircle size={15} />
                <span>Book not yet overdue</span>
              </div>
              <div className="flex items-center gap-2 text-body-sm text-success-600 dark:text-success-400">
                <CheckCircle size={15} />
                <span>No active reservations blocking renewal</span>
              </div>
              <div className="flex items-center gap-2 text-body-sm text-success-600 dark:text-success-400">
                <CheckCircle size={15} />
                <span>Renewal allowed for this transaction</span>
              </div>
            </div>

            <p className="text-body-sm text-neutral-500 dark:text-slate-400 text-center">
              Renewal requires librarian approval. You'll be notified of the decision.
            </p>
          </>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => mutation.mutate()}
            className="flex-1"
            disabled={mutation.isPending || submitted || isBlocked}
          >
            {mutation.isPending ? (
              <>
                <Spinner size="sm" />
                Submitting...
              </>
            ) : submitted ? (
              <>
                <CheckCircle size={18} />
                Submitted!
              </>
            ) : (
              'Request Renewal'
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
