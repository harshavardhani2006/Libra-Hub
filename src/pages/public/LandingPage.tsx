import { useEffect, useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { HeroSection } from '@/features/public/HeroSection';
import { StatsSection } from '@/features/public/StatsSection';
import { FeaturedBooks } from '@/features/public/FeaturedBooks';
import { CategoriesSection } from '@/features/public/CategoriesSection';
import { PopularBooksSection } from '@/features/public/PopularBooksSection';
import { TopRatedBooks } from '@/features/public/TopRatedBooks';
import { TestimonialsSection } from '@/features/public/TestimonialsSection';
import { FAQSection } from '@/features/public/FAQSection';
import { ContactSection } from '@/features/public/ContactSection';

export default function LandingPage() {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const handler = () => setShowTop(window.scrollY > 400);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  return (
    <div className="page-enter">
      <HeroSection />
      <StatsSection />
      <FeaturedBooks />
      <CategoriesSection />
      <PopularBooksSection />
      <TopRatedBooks />
      <TestimonialsSection />
      <FAQSection />
      <ContactSection />

      {/* Back to top */}
      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="
            fixed bottom-8 right-6 z-40
            w-11 h-11 rounded-full
            bg-primary-600 hover:bg-primary-500 text-white shadow-lg
            flex items-center justify-center
            transition-all duration-200 animate-fade-slide-up
          "
        >
          <ChevronUp size={20} />
        </button>
      )}
    </div>
  );
}
