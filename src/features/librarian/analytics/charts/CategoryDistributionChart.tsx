import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { Skeleton } from '@/components/ui/Skeleton';
import { PieChart as PieIcon } from 'lucide-react';

interface DataPoint {
  category: string;
  count: number;
}

const CHART_COLORS = [
  'var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)',
  'var(--chart-5)', 'var(--chart-6)', 'var(--chart-7)', 'var(--chart-8)',
];

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-lg px-3 py-2 shadow-md">
      <p className="text-[var(--text-primary)] text-sm font-semibold">{payload[0].name}</p>
      <p className="text-[var(--text-secondary)] text-xs">{payload[0].value} borrows</p>
    </div>
  );
}

export function CategoryDistributionChart({
  data,
  isLoading,
}: {
  data: DataPoint[];
  isLoading: boolean;
}) {
  if (isLoading) return <Skeleton className="h-[300px] w-full rounded-xl" />;

  if (!data.length) {
    return (
      <div className="h-[300px] flex flex-col items-center justify-center text-neutral-400 dark:text-slate-500 gap-2">
        <PieIcon size={32} />
        <p className="text-body-sm">No category data for this period</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          dataKey="count"
          nameKey="category"
          cx="50%"
          cy="45%"
          innerRadius={55}
          outerRadius={95}
          paddingAngle={2}
          isAnimationActive
        >
          {data.map((_, i) => (
            <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          formatter={(value) => (
            <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
