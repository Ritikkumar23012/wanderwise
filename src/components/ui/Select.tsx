import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  wrapperClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, hint, wrapperClassName, id, children, ...rest }, ref) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    return (
      <div className={cn('space-y-1.5', wrapperClassName)}>
        {label ? (
          <label
            htmlFor={selectId}
            className="block text-xs font-semibold uppercase tracking-wide text-ink-700/75 dark:text-sand-100/70"
          >
            {label}
          </label>
        ) : null}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            className={cn(
              'h-11 w-full appearance-none rounded-2xl border border-ink-900/10 bg-white px-4 pr-10 text-sm font-medium text-ink-900 transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-white/15 dark:bg-ink-900/60 dark:text-white',
              className,
            )}
            {...rest}
          >
            {children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-700/70 dark:text-sand-100/70"
            aria-hidden="true"
          />
        </div>
        {hint ? (
          <p className="text-xs text-ink-700/70 dark:text-sand-100/70">{hint}</p>
        ) : null}
      </div>
    );
  },
);

Select.displayName = 'Select';
