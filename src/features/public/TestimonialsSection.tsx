import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { StarRating } from '@/components/ui/StarRating';

const TESTIMONIALS = [
  { name: 'Alex Kumar', dept: 'Computer Science, Year 3', rating: 5, text: 'LibraHub has completely transformed how I access academic resources. Borrowing and returning books has never been easier!', initials: 'AK' },
  { name: 'Priya Sharma', dept: 'Business Administration, Year 2', rating: 5, text: 'The reservation system is amazing. I can queue for popular books and get notified instantly when they\'re available.', initials: 'PS' },
  { name: 'James Wilson', dept: 'Engineering, Year 4', rating: 4, text: 'Love the reading journey feature. It\'s so satisfying to see my progress and earn badges for milestones!', initials: 'JW' },
  { name: 'Aisha Patel', dept: 'Literature, Year 1', rating: 5, text: 'The book catalog is extensive and the search filters make it so easy to find exactly what I need for my studies.', initials: 'AP' },
  { name: 'Carlos Mendez', dept: 'Data Science, Year 3', rating: 5, text: 'Best digital library I\'ve used. The dark mode is beautiful and the interface is incredibly intuitive.', initials: 'CM' },
];

export function TestimonialsSection() {
  const [current, setCurrent] = useState(0);
  const [hovered, setHovered] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const next = () => setCurrent(i => (i + 1) % TESTIMONIALS.length);
  const prev = () => setCurrent(i => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);

  useEffect(() => {
    if (hovered) return;
    intervalRef.current = setInterval(next, 5000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [hovered]);

  const t = TESTIMONIALS[current];

  return (
    <section className="py-16 bg-gradient-to-br from-primary-50 to-indigo-50 dark:from-slate-900 dark:to-slate-800">
      <div className="max-w-3xl mx-auto px-4 text-center">
        <h2 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100 mb-10">
          What Students Say
        </h2>

        <div
          className="bg-white dark:bg-dark-surface rounded-2xl shadow-md p-8 relative"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          aria-live="polite"
        >
          {/* Avatar */}
          <div className="w-16 h-16 rounded-full bg-primary-100 dark:bg-slate-600 flex items-center justify-center text-primary-600 dark:text-primary-400 font-display font-bold text-xl mx-auto mb-4">
            {t.initials}
          </div>

          <StarRating value={t.rating} size={18} className="justify-center mb-4" />

          <p className="text-body-lg text-neutral-700 dark:text-slate-200 italic mb-6 leading-relaxed">
            "{t.text}"
          </p>

          <p className="font-display font-semibold text-neutral-900 dark:text-slate-100">{t.name}</p>
          <p className="text-body-sm text-neutral-500 dark:text-slate-400">{t.dept}</p>

          {/* Arrows */}
          <button onClick={prev} aria-label="Previous testimonial" className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full hover:bg-neutral-100 dark:hover:bg-slate-700 transition-colors">
            <ChevronLeft size={20} className="text-neutral-400" />
          </button>
          <button onClick={next} aria-label="Next testimonial" className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full hover:bg-neutral-100 dark:hover:bg-slate-700 transition-colors">
            <ChevronRight size={20} className="text-neutral-400" />
          </button>
        </div>

        {/* Dots */}
        <div className="flex justify-center gap-2 mt-5">
          {TESTIMONIALS.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Go to testimonial ${i + 1}`}
              className={`w-2.5 h-2.5 rounded-full transition-all ${i === current ? 'bg-primary-600 w-6' : 'bg-neutral-300 dark:bg-slate-600'}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
