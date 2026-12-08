import { Lightbulb, PiggyBank } from 'lucide-react';
import type { SavingsSuggestion } from '@/types';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface SavingsTipsProps {
  suggestions: SavingsSuggestion[];
  format: (amountInr: number) => string;
}

export function SavingsTips({ suggestions, format }: SavingsTipsProps) {
  const totalSavings = suggestions.reduce((sum, suggestion) => sum + suggestion.savings, 0);

  return (
    <Card>
      <CardHeader
        icon={<PiggyBank className="h-5 w-5" aria-hidden="true" />}
        title="Ways to bring the cost down"
        description="Practical swaps for this itinerary, ranked by savings."
        action={
          totalSavings > 0 ? (
            <Badge tone="success">Save up to {format(totalSavings)}</Badge>
          ) : undefined
        }
      />
      {suggestions.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
          Your budget is already lean for this style. The 10% buffer is the one number not to cut.
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {suggestions.map((suggestion) => (
            <li
              key={suggestion.id}
              className="flex items-start gap-3 rounded-2xl border border-ink-900/[0.06] p-3 dark:border-white/10"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sunset-50 text-sunset-700 dark:bg-sunset-500/15 dark:text-sunset-200">
                <Lightbulb className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-ink-900 dark:text-white">
                    {suggestion.title}
                  </p>
                  <Badge tone="success">−{format(suggestion.savings)}</Badge>
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-ink-700/70 dark:text-sand-100/70">
                  {suggestion.detail}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
