import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

interface FilterBarProps {
  title?: string;
  resultLabel?: string;
  onClear?: () => void;
  clearLabel?: string;
  children: ReactNode;
  className?: string;
}

export function FilterBar({
  title = 'Filters',
  resultLabel,
  onClear,
  clearLabel = 'Clear all',
  children,
  className,
}: FilterBarProps) {
  return (
    <div
      className={cn(
        'rounded-3xl border border-ink-900/[0.06] bg-white/85 p-4 shadow-sm backdrop-blur dark:border-white/10 dark:bg-ink-800/70 sm:p-5',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-sm font-bold text-ink-900 dark:text-white">{title}</h2>
          {resultLabel ? (
            <span className="text-xs font-medium text-ink-700/70 dark:text-sand-100/70">
              {resultLabel}
            </span>
          ) : null}
        </div>
        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-ink-700/70 transition hover:bg-ink-900/5 hover:text-ink-900 dark:text-sand-100/70 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            {clearLabel}
          </button>
        ) : null}
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}
