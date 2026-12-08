import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

type Tone = 'brand' | 'sunset' | 'neutral' | 'success' | 'warning' | 'danger' | 'outline';

const TONES: Record<Tone, string> = {
  brand:
    'bg-brand-50 text-brand-800 ring-brand-600/15 dark:bg-brand-500/15 dark:text-brand-100 dark:ring-brand-400/20',
  sunset:
    'bg-sunset-50 text-sunset-800 ring-sunset-500/20 dark:bg-sunset-500/15 dark:text-sunset-100 dark:ring-sunset-400/20',
  neutral:
    'bg-sand-100 text-ink-800 ring-ink-900/10 dark:bg-white/10 dark:text-sand-100 dark:ring-white/10',
  success:
    'bg-emerald-50 text-emerald-800 ring-emerald-600/15 dark:bg-emerald-500/15 dark:text-emerald-100 dark:ring-emerald-400/20',
  warning:
    'bg-amber-50 text-amber-900 ring-amber-500/20 dark:bg-amber-400/15 dark:text-amber-100 dark:ring-amber-300/20',
  danger:
    'bg-rose-50 text-rose-800 ring-rose-500/20 dark:bg-rose-500/15 dark:text-rose-100 dark:ring-rose-400/20',
  outline:
    'bg-transparent text-ink-700 ring-ink-900/20 dark:text-sand-100 dark:ring-white/25',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  size?: 'sm' | 'md';
  icon?: ReactNode;
}

export function Badge({
  className,
  tone = 'neutral',
  size = 'sm',
  icon,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-full font-semibold ring-1 ring-inset',
        size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs',
        TONES[tone],
        className,
      )}
      {...rest}
    >
      {icon ? <span className="shrink-0" aria-hidden="true">{icon}</span> : null}
      <span className="truncate">{children}</span>
    </span>
  );
}
