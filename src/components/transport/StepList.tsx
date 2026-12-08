import { Lightbulb } from 'lucide-react';
import type { RouteStep } from '@/types';
import { durationLabel } from '@/utils/date';
import { ROUTE_ICON, ROUTE_LABEL } from '@/components/transport/modeMeta';
import { cn } from '@/utils/cn';

export function StepList({ steps, className }: { steps: RouteStep[]; className?: string }) {
  return (
    <ol aria-label="Step-by-step route" className={cn('space-y-3', className)}>
      {steps.map((step, index) => {
        const Icon = ROUTE_ICON[step.mode];
        return (
          <li key={step.id} className="relative flex gap-3">
            <div className="flex flex-col items-center">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-600/15 dark:bg-brand-500/15 dark:text-brand-200 dark:ring-brand-400/20">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              {index < steps.length - 1 ? (
                <span className="mt-1 w-px flex-1 bg-ink-900/10 dark:bg-white/15" aria-hidden="true" />
              ) : null}
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-sm font-bold text-ink-900 dark:text-white">
                  {index + 1}. {step.title}
                </p>
                {step.durationMinutes ? (
                  <span className="rounded-full bg-sand-100 px-2 py-0.5 text-[10px] font-bold text-ink-700/70 dark:bg-white/10 dark:text-sand-100/70">
                    {durationLabel(step.durationMinutes)}
                  </span>
                ) : null}
                <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
                  {ROUTE_LABEL[step.mode]}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ink-700/70 dark:text-sand-100/70">
                {step.detail}
              </p>
              {step.costNote ? (
                <p className="mt-1 text-[11px] font-semibold text-ink-800 dark:text-sand-100/80">
                  {step.costNote}
                </p>
              ) : null}
              {step.tip ? (
                <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-sunset-50 px-2.5 py-1.5 text-[11px] leading-snug text-sunset-900 dark:bg-sunset-500/10 dark:text-sunset-100/85">
                  <Lightbulb className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                  {step.tip}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
