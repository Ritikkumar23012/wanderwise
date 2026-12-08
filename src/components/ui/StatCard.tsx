import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

const TONES = {
  brand: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200',
  sunset: 'bg-sunset-50 text-sunset-700 dark:bg-sunset-500/15 dark:text-sunset-200',
  neutral: 'bg-sand-100 text-ink-700 dark:bg-white/10 dark:text-sand-100',
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200',
};

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
  tone?: keyof typeof TONES;
  className?: string;
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-ink-900/[0.06] bg-white p-4 shadow-sm dark:border-white/10 dark:bg-ink-800/70',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
          {label}
        </p>
        {Icon ? (
          <span className={cn('flex h-8 w-8 items-center justify-center rounded-xl', TONES[tone])}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <p className="mt-2 font-display text-xl font-bold leading-tight text-ink-900 dark:text-white">
        {value}
      </p>
      {hint ? (
        <p className="mt-1 text-xs text-ink-700/70 dark:text-sand-100/70">{hint}</p>
      ) : null}
    </div>
  );
}
