import { cn } from '@/utils/cn';

interface Option<T extends string> {
  value: T;
  label: string;
  description?: string;
}

interface SegmentedControlProps<T extends string> {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn('grid gap-2 sm:grid-cols-3', className)}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-2xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink-900',
              selected
                ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600/30 dark:border-brand-400 dark:bg-brand-500/15'
                : 'border-ink-900/10 bg-white hover:border-brand-300 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-brand-400/50',
            )}
          >
            <span
              className={cn(
                'block text-sm font-bold',
                selected ? 'text-brand-800 dark:text-brand-100' : 'text-ink-900 dark:text-white',
              )}
            >
              {option.label}
            </span>
            {option.description ? (
              <span className="mt-1 block text-[11px] leading-snug text-ink-700/70 dark:text-sand-100/70">
                {option.description}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
