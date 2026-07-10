import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { Skeleton } from '@/components/ui/Skeleton';
import { BarChart2 } from 'lucide-react';

interface DataPoint {
  title: string;
  borrows: number;
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-lg px-3 py-2 shadow-md max-w-[200px]">
      <p className="text-[var(--text-primary)] text-sm font-semibold line-clamp-2">{payload[0].payload.title}</p>
      <p className="text-[var(--text-secondary)] text-xs mt-0.5">{payload[0].value} borrows</p>
    </div>
  );
}

export function MostBorrowedChart({
  data,
  isLoading,
}: {
  data: DataPoint[];
  isLoading: boolean;
}) {
  if (isLoading) return <Skeleton className="h-[350px] w-full rounded-xl" />;

  if (!data.length) {
    return (
      <div className="h-[350px] flex flex-col items-center justify-center text-neutral-400 dark:text-slate-500 gap-2">
        <BarChart2 size={32} />
        <p className="text-body-sm">No borrow data for this period</p>
      </div>
    );
  }

  // Truncate long titles for display
  const displayData = data.map(d => ({
    ...d,
    shortTitle: d.title.length > 22 ? d.title.slice(0, 22) + '…' : d.title,
  }));

  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart
        data={displayData}
        layout="vertical"
        margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
      >
        <XAxis
          type="number"
          allowDecimals={false}
          tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          dataKey="shortTitle"
          type="category"
          width={130}
          tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'var(--bg-elevated)', opacity: 0.4 }} />
        <Bar dataKey="borrows" radius={[0, 4, 4, 0]} isAnimationActive>
          {displayData.map((_, i) => (
            <Cell
              key={i}
              fill={i === 0 ? 'var(--chart-1)' : i === 1 ? 'var(--chart-2)' : i === 2 ? 'var(--chart-3)' : 'var(--chart-5)'}
              opacity={1 - i * 0.06}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
