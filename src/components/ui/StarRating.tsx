import { useState } from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  max?: number;
  interactive?: boolean;
  onChange?: (value: number) => void;
  size?: number;
  showValue?: boolean;
  className?: string;
}

export function StarRating({
  value,
  max = 5,
  interactive = false,
  onChange,
  size = 14,
  showValue = false,
  className = '',
}: StarRatingProps) {
  const [hovered, setHovered] = useState(0);
  const display = interactive && hovered > 0 ? hovered : value;

  return (
    <div className={`inline-flex items-center gap-0.5 ${className}`} role={interactive ? 'group' : undefined} aria-label={`Rating: ${value} out of ${max}`}>
      {Array.from({ length: max }).map((_, i) => {
        const filled = i + 1 <= display;
        return (
          <button
            key={i}
            type="button"
            disabled={!interactive}
            aria-label={interactive ? `Rate ${i + 1} stars` : undefined}
            onClick={() => interactive && onChange?.(i + 1)}
            onMouseEnter={() => interactive && setHovered(i + 1)}
            onMouseLeave={() => interactive && setHovered(0)}
            className={interactive ? 'cursor-pointer focus:outline-none' : 'cursor-default pointer-events-none'}
          >
            <Star
              size={size}
              className={filled ? 'text-accent-500 fill-accent-500' : 'text-neutral-300 dark:text-slate-600'}
            />
          </button>
        );
      })}
      {showValue && (
        <span className="ml-1 text-body-sm text-neutral-500 dark:text-slate-400">
          {value > 0 ? value.toFixed(1) : '—'}
        </span>
      )}
    </div>
  );
}
