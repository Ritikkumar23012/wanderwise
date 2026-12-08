import { cn } from '@/utils/cn';

interface ProgressBarProps {
  value: number;
  max: number;
  label: string;
  tone?: 'brand' | 'sunset' | 'danger';
  className?: string;
}

export function ProgressBar({
  value,
  max,
  label,
  tone = 'brand',
  className,
}: ProgressBarProps) {
  const safeMax = Math.max(1, max);
  const percent = Math.min(100, Math.max(0, (value / safeMax) * 100));
  const toneClass =
    tone === 'danger' ? 'bg-rose-500' : tone === 'sunset' ? 'bg-sunset-500' : 'bg-brand-600';
  return (
    <div className={className}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={Math.round(value)}
        className="h-2.5 w-full overflow-hidden rounded-full bg-ink-900/10 dark:bg-white/10"
      >
        <div
          className={cn('h-full rounded-full transition-all duration-500', toneClass)}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
