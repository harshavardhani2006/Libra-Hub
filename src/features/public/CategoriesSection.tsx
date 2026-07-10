import { useNavigate } from 'react-router-dom';

const CATEGORIES = [
  { label: 'Programming', icon: '💻' },
  { label: 'Self Help',   icon: '🌱' },
  { label: 'Fiction',     icon: '📖' },
  { label: 'Finance',     icon: '💰' },
  { label: 'Engineering', icon: '⚙️' },
  { label: 'History',     icon: '🏛️' },
  { label: 'Science',     icon: '🔬' },
  { label: 'Design',      icon: '🎨' },
];

export function CategoriesSection() {
  const navigate = useNavigate();

  return (
    <section id="browse" className="py-16 bg-white dark:bg-dark-surface">
      <div className="max-w-5xl mx-auto px-4">
        <h2 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100 mb-3 text-center">
          Browse by Category
        </h2>
        <p className="text-body-lg text-neutral-500 dark:text-slate-400 mb-10 text-center">
          Discover books across all subjects
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {CATEGORIES.map(cat => (
            <button
              key={cat.label}
              onClick={() => navigate(`/register`)}
              className="
                flex items-center gap-3 px-4 py-3.5 rounded-xl
                border border-neutral-200 dark:border-slate-600
                bg-white dark:bg-dark-surface
                hover:border-primary-400 hover:bg-primary-50 dark:hover:bg-slate-700
                transition-all duration-200 group
                focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-2
              "
            >
              <span className="text-2xl" role="img" aria-label={cat.label}>{cat.icon}</span>
              <span className="text-body-md font-medium text-neutral-700 dark:text-slate-300 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                {cat.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
