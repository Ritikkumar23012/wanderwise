import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
  headingLevel?: 1 | 2 | 3;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  headingLevel = 3,
}: EmptyStateProps) {
  const Heading = `h${headingLevel}` as 'h1' | 'h2' | 'h3';

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-dashed border-ink-900/15 bg-white/60 px-6 py-12 text-center dark:border-white/15 dark:bg-white/[0.03]',
        className,
      )}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </span>
      <Heading className="mt-4 font-display text-lg font-bold text-ink-900 dark:text-white">
        {title}
      </Heading>
      <p className="mt-1 max-w-md text-sm text-ink-700/70 dark:text-sand-100/70">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
