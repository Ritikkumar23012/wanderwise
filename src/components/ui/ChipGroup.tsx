import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: ReactNode;
}

interface ChipGroupProps<T extends string> {
  options: ChipOption<T>[];
  value: T[];
  onChange: (next: T[]) => void;
  ariaLabel: string;
  single?: boolean;
  className?: string;
  size?: 'sm' | 'md';
}

export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  single = false,
  className,
  size = 'md',
}: ChipGroupProps<T>) {
  const toggle = (next: T) => {
    if (single) {
      onChange(value.includes(next) ? [] : [next]);
      return;
    }
    onChange(value.includes(next) ? value.filter((item) => item !== next) : [...value, next]);
  };

  return (
    <div role="group" aria-label={ariaLabel} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((option) => {
        const selected = value.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            title={option.description}
            onClick={() => toggle(option.value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-ink-900',
              size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm',
              selected
                ? 'border-brand-600 bg-brand-600 text-white shadow-sm shadow-brand-700/20'
                : 'border-ink-900/10 bg-white text-ink-700 hover:border-brand-400 hover:text-brand-700 dark:border-white/15 dark:bg-white/5 dark:text-sand-100/80 dark:hover:border-brand-400/60 dark:hover:text-brand-200',
            )}
          >
            {option.icon ? <span aria-hidden="true">{option.icon}</span> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
