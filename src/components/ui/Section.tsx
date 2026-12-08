import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface SectionProps {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function Section({
  id,
  eyebrow,
  title,
  description,
  action,
  children,
  className,
}: SectionProps) {
  return (
    <section id={id} className={cn('scroll-mt-24', className)} aria-labelledby={`${id ?? title}-heading`}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          {eyebrow ? (
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-sunset-700 dark:text-sunset-400">
              {eyebrow}
            </p>
          ) : null}
          <h2
            id={`${id ?? title}-heading`}
            className="mt-1 font-display text-2xl font-bold tracking-tight text-ink-900 dark:text-white sm:text-3xl"
          >
            {title}
          </h2>
          {description ? (
            <p className="mt-2 text-sm text-ink-700/70 dark:text-sand-100/70">{description}</p>
          ) : null}
        </div>
        {action ? <div>{action}</div> : null}
      </div>
      {children}
    </section>
  );
}
