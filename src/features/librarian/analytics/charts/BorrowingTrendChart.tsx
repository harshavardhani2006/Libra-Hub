import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { Skeleton } from '@/components/ui/Skeleton';
import { TrendingUp } from 'lucide-react';

interface DataPoint {
  period: string;
  count: number;
}

interface BorrowingTrendChartProps {
  data: DataPoint[];
  isLoading: boolean;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-lg px-3 py-2 shadow-md">
      <p className="text-[var(--text-secondary)] text-xs mb-1">{label}</p>
      <p className="text-[var(--text-primary)] text-sm font-semibold">{payload[0].value} borrows</p>
    </div>
  );
}

export function BorrowingTrendChart({ data, isLoading }: BorrowingTrendChartProps) {
  if (isLoading) return <Skeleton className="h-[300px] w-full rounded-xl" />;

  if (!data.length) {
    return (
      <div className="h-[300px] flex flex-col items-center justify-center text-neutral-400 dark:text-slate-500 gap-2">
        <TrendingUp size={32} />
        <p className="text-body-sm">No borrowing data for this period</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis
          dataKey="period"
          tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
          axisLine={{ stroke: 'var(--border)' }}
          tickLine={false}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<CustomTooltip />} />
        <Line
          type="monotone"
          dataKey="count"
          stroke="var(--primary-600)"
          strokeWidth={2.5}
          dot={{ fill: 'var(--primary-600)', r: 4, strokeWidth: 0 }}
          activeDot={{ r: 6, strokeWidth: 0 }}
          isAnimationActive
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
