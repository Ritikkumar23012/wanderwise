import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BudgetSummary, StyleComparison, TravelStyle } from '@/types';
import { BUDGET_CATEGORY_META, STYLE_META } from '@/utils/constants';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { PieChart as PieIcon, BarChart3 } from 'lucide-react';

interface BudgetChartsProps {
  summary: BudgetSummary;
  comparisons: StyleComparison[];
  currentStyle: TravelStyle;
  format: (amountInr: number) => string;
  compact: (amountInr: number) => string;
}

export function BudgetCharts({
  summary,
  comparisons,
  currentStyle,
  format,
  compact,
}: BudgetChartsProps) {
  const categoryData = summary.lineItems
    .filter((item) => item.amount > 0)
    .map((item) => ({
      id: item.id,
      name: item.label,
      value: item.amount,
      color: BUDGET_CATEGORY_META[item.category].color,
    }));

  const styleData = comparisons.map((comparison) => ({
    name: STYLE_META[comparison.style].label,
    total: comparison.total,
    // Avoid a data key called `style`: Recharts spreads each entry into the
    // SVG shape props, and a string `style` breaks the <path> element.
    styleKey: comparison.style,
  }));

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader
          icon={<PieIcon className="h-5 w-5" aria-hidden="true" />}
          title="Where the money goes"
          description="Every category plus the 10% emergency buffer."
        />
        <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row">
          <div className="relative h-52 w-52 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={2}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {categoryData.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={entry.color}
                      aria-label={`${entry.name}: ${format(entry.value)}`}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => format(Number(value))}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid rgba(13,27,30,0.1)',
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-700/70 dark:text-sand-100/70">
                Total
              </span>
              <span className="font-display text-lg font-extrabold text-ink-900 dark:text-white">
                {compact(summary.total)}
              </span>
            </div>
          </div>
          <ul className="w-full space-y-1.5">
            {categoryData.map((entry) => (
              <li key={entry.id} className="flex items-center gap-2 text-xs">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color }}
                  aria-hidden="true"
                />
                <span className="flex-1 truncate text-ink-700/70 dark:text-sand-100/70">
                  {entry.name}
                </span>
                <span className="font-bold text-ink-900 dark:text-white">{format(entry.value)}</span>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <Card>
        <CardHeader
          icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
          title="Budget vs. travel style"
          description="What the same trip costs at each comfort level."
          action={<Badge tone="brand">{STYLE_META[currentStyle].label} selected</Badge>}
        />
        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={styleData} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(13,27,30,0.08)" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: 'currentColor' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(value) => compact(Number(value))}
                tick={{ fontSize: 10, fill: 'currentColor' }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip
                formatter={(value) => format(Number(value))}
                contentStyle={{
                  borderRadius: 12,
                  border: '1px solid rgba(13,27,30,0.1)',
                  fontSize: 12,
                }}
                cursor={{ fill: 'rgba(13,27,30,0.04)' }}
              />
              <Bar dataKey="total" radius={[8, 8, 0, 0]} isAnimationActive={false}>
                {styleData.map((entry) => (
                  <Cell
                    key={entry.styleKey}
                    fill={entry.styleKey === currentStyle ? '#0d857f' : '#c2d6d2'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-[11px] text-ink-700/70 dark:text-sand-100/70">
          Based on destination averages, your dates, group size and selected transport.
        </p>
      </Card>
    </div>
  );
}
