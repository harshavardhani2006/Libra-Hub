import { CheckCircle } from 'lucide-react';
import { formatDate } from '@/lib/dateUtils';

// ─── Types ────────────────────────────────────────────────────────────────────

export type JourneyStage =
  | 'borrowed'
  | 'reading'
  | 'renewed'
  | 'return_requested'
  | 'returned'
  | 'reviewed'
  | 'badge_earned';

export interface ReadingJourneyProps {
  currentStage: JourneyStage;
  completedStages: JourneyStage[];
  stageDates?: Partial<Record<JourneyStage, string>>;
  /** Render as horizontal compact steps (for dashboard widget) */
  compact?: boolean;
}

// ─── Stage metadata ───────────────────────────────────────────────────────────

interface StageDef {
  key: JourneyStage;
  label: string;
  icon: string;
}

const STAGES: StageDef[] = [
  { key: 'borrowed',         label: 'Borrowed',         icon: '📖' },
  { key: 'reading',          label: 'Reading',           icon: '📚' },
  { key: 'renewed',          label: 'Renewed',           icon: '🔄' },
  { key: 'return_requested', label: 'Return Requested',  icon: '↩️' },
  { key: 'returned',         label: 'Returned',          icon: '✅' },
  { key: 'reviewed',         label: 'Reviewed',          icon: '✍️' },
  { key: 'badge_earned',     label: 'Badge Earned',      icon: '🏆' },
];

// ─── Vertical timeline ────────────────────────────────────────────────────────

export function ReadingJourneyTimeline({
  currentStage,
  completedStages,
  stageDates = {},
  compact = false,
}: ReadingJourneyProps) {
  const completed = new Set(completedStages);
  const isCurrent = (key: JourneyStage) => key === currentStage;
  const isCompleted = (key: JourneyStage) => completed.has(key);

  if (compact) {
    return <CompactTimeline stages={STAGES} completed={completed} current={currentStage} stageDates={stageDates} />;
  }

  return (
    <div className="space-y-1">
      {STAGES.map((stage, idx) => {
        const done = isCompleted(stage.key);
        const current = isCurrent(stage.key);
        const isLast = idx === STAGES.length - 1;
        const date = stageDates[stage.key];

        return (
          <div key={stage.key} className="flex gap-4">
            {/* Circle + connector */}
            <div className="flex flex-col items-center">
              <div
                className={`
                  w-8 h-8 rounded-full flex items-center justify-center shrink-0 z-10 transition-all
                  ${done
                    ? 'bg-primary-600 text-white shadow-sm'
                    : current
                      ? 'bg-white dark:bg-dark-surface border-2 border-primary-500 text-primary-500 shadow-md ring-4 ring-primary-100 dark:ring-primary-900/30 animate-pulse'
                      : 'bg-neutral-100 dark:bg-slate-800 border-2 border-neutral-200 dark:border-slate-600 text-neutral-300 dark:text-slate-600'
                  }
                `}
              >
                {done ? (
                  <CheckCircle size={16} className="text-white" />
                ) : (
                  <span className="text-xs">{stage.icon}</span>
                )}
              </div>
              {!isLast && (
                <div
                  className={`w-0.5 flex-1 min-h-[24px] mt-1 rounded-full transition-colors ${
                    done ? 'bg-primary-400' : 'bg-neutral-200 dark:bg-slate-700'
                  }`}
                />
              )}
            </div>

            {/* Label */}
            <div className={`pb-6 ${isLast ? '' : ''}`}>
              <p
                className={`font-medium text-body-sm leading-tight mt-1.5 ${
                  done
                    ? 'text-primary-700 dark:text-primary-400'
                    : current
                      ? 'text-neutral-900 dark:text-slate-100'
                      : 'text-neutral-400 dark:text-slate-500'
                }`}
              >
                {stage.label}
                {current && (
                  <span className="ml-2 text-caption text-primary-500 font-normal">Active</span>
                )}
              </p>
              {date && (
                <p className="text-caption text-neutral-400 dark:text-slate-500 mt-0.5">
                  {formatDate(date)}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Compact horizontal ───────────────────────────────────────────────────────

function CompactTimeline({
  stages,
  completed,
  current,
}: {
  stages: StageDef[];
  completed: Set<JourneyStage>;
  current: JourneyStage;
  stageDates?: Partial<Record<JourneyStage, string>>;
}) {
  // In compact mode, only show meaningful stages (skip renewed if not in path)
  const visible = stages.filter(
    s => s.key !== 'renewed' || completed.has('renewed')
  );

  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1">
      {visible.map((stage, idx) => {
        const done = completed.has(stage.key);
        const isCur = stage.key === current;
        const isLast = idx === visible.length - 1;

        return (
          <div key={stage.key} className="flex items-center gap-1 shrink-0">
            <div className="flex flex-col items-center gap-1">
              <div
                title={stage.label}
                className={`
                  w-6 h-6 rounded-full flex items-center justify-center text-[10px] shrink-0
                  ${done
                    ? 'bg-primary-600 text-white'
                    : isCur
                      ? 'border-2 border-primary-500 bg-white dark:bg-dark-surface text-primary-500 animate-pulse'
                      : 'bg-neutral-100 dark:bg-slate-800 border border-neutral-200 dark:border-slate-600 text-neutral-300 dark:text-slate-600'
                  }
                `}
              >
                {done ? '✓' : stage.icon}
              </div>
              <span className={`text-[9px] whitespace-nowrap ${done ? 'text-primary-600 dark:text-primary-400' : isCur ? 'text-neutral-700 dark:text-slate-200' : 'text-neutral-400 dark:text-slate-500'}`}>
                {stage.label.split(' ')[0]}
              </span>
            </div>
            {!isLast && (
              <div className={`w-6 h-0.5 mb-3 rounded-full ${done ? 'bg-primary-400' : 'bg-neutral-200 dark:bg-slate-700'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
