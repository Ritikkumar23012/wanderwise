import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  padded?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, interactive, padded = true, children, ...rest }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-3xl border border-ink-900/[0.06] bg-white shadow-card dark:border-white/10 dark:bg-ink-800/85',
        padded && 'p-5 sm:p-6',
        interactive &&
          'transition duration-300 hover:-translate-y-0.5 hover:shadow-lift focus-within:shadow-lift',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  ),
);

Card.displayName = 'Card';

export function CardHeader({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon ? (
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold leading-tight text-ink-900 dark:text-white">
            {title}
          </h3>
          {description ? (
            <p className="mt-1 text-sm text-ink-700/70 dark:text-sand-100/70">{description}</p>
          ) : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
