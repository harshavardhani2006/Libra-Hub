import { useState } from 'react';
import { Plus, Minus } from 'lucide-react';

const FAQS = [
  { q: 'How many books can I borrow at once?', a: 'You can borrow up to 3 books at a time. Once you return a book and the librarian confirms it, you can borrow another.' },
  { q: 'How long can I keep a borrowed book?', a: 'The standard borrowing period is 14 days. You can request a 7-day renewal once per book if no one else has reserved it.' },
  { q: 'How do I reserve a book that is unavailable?', a: 'On the book details page, click "Reserve Book". You\'ll be added to the waiting queue and notified by email when the book becomes available.' },
  { q: 'How long is a reservation held for me?', a: 'Once notified that your reserved book is available, you have 48 hours to borrow it. After that, the reservation expires and moves to the next student in queue.' },
  { q: 'Can I extend my borrowing period?', a: 'Yes! Submit a renewal request from your dashboard. The librarian will approve or reject it within 24 hours. Renewals extend the due date by 7 days.' },
  { q: 'How do I return a book?', a: 'Submit a "Return Request" from your dashboard. Bring the physical book to the library and the librarian will confirm the return, updating your record.' },
  { q: 'How do I register for LibraHub?', a: 'Click "Register" on the home page, enter your full name and email, create a password, and you\'re ready to start borrowing!' },
];

export function FAQSection() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section className="py-16 bg-neutral-50 dark:bg-dark-base">
      <div className="max-w-3xl mx-auto px-4">
        <h2 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100 mb-10 text-center">
          Frequently Asked Questions
        </h2>

        <div className="space-y-3">
          {FAQS.map((faq, i) => (
            <div key={i} className="bg-white dark:bg-dark-surface rounded-xl border border-neutral-100 dark:border-slate-700 overflow-hidden">
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="w-full flex items-center justify-between px-6 py-4 text-left focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-inset"
                aria-expanded={open === i}
                aria-controls={`faq-${i}`}
              >
                <span className="font-medium text-body-md text-neutral-900 dark:text-slate-100 pr-4">{faq.q}</span>
                <span className="shrink-0 text-primary-600 dark:text-primary-400 transition-transform duration-200" style={{ transform: open === i ? 'rotate(45deg)' : 'none' }}>
                  {open === i ? <Minus size={18} /> : <Plus size={18} />}
                </span>
              </button>

              <div
                id={`faq-${i}`}
                className="overflow-hidden transition-all duration-200 ease-in-out"
                style={{ maxHeight: open === i ? '200px' : '0px', opacity: open === i ? 1 : 0 }}
              >
                <p className="px-6 pb-5 text-body-md text-neutral-600 dark:text-slate-300 leading-relaxed">
                  {faq.a}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
