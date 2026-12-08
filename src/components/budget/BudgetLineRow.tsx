import type { BudgetItem } from '@/types';
import { BUDGET_CATEGORY_META } from '@/utils/constants';
import { Slider } from '@/components/ui/Slider';
import { cn } from '@/utils/cn';

const UNIT_LABEL: Record<BudgetItem['unit'], string> = {
  person: 'per person',
  'room-night': 'per room-night',
  'person-day': 'per person-day',
  day: 'per day',
  trip: 'one-off',
};

interface BudgetLineRowProps {
  item: BudgetItem;
  format: (amountInr: number) => string;
  onChangeRate: (id: string, rate: number) => void;
}

export function BudgetLineRow({ item, format, onChangeRate }: BudgetLineRowProps) {
  const meta = BUDGET_CATEGORY_META[item.category];
  const max = item.max ?? Math.max(item.rate * 2, 5000);
  const min = item.min ?? 0;

  if (!item.editable) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-ink-900/10 bg-sand-50/60 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: meta.color }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink-900 dark:text-white">
              {item.label}
            </p>
            <p className="text-[11px] text-ink-700/70 dark:text-sand-100/70">{item.note}</p>
          </div>
        </div>
        <p className="shrink-0 text-sm font-bold text-ink-900 dark:text-white">
          {format(item.amount)}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-ink-900/[0.06] bg-white p-3.5 dark:border-white/10 dark:bg-ink-800/60">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: meta.color }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-snug text-ink-900 dark:text-white">
              {item.label}
            </p>
            <p className="mt-0.5 text-[11px] text-ink-700/70 dark:text-sand-100/70">
              {format(item.rate)} {UNIT_LABEL[item.unit]} × {item.quantity}
              {item.note ? ` · ${item.note}` : ''}
            </p>
          </div>
        </div>
        <p className="shrink-0 font-display text-base font-extrabold tabular-nums text-ink-900 dark:text-white">
          {format(item.amount)}
        </p>
      </div>
      <Slider
        className={cn('mt-3')}
        label="Rate"
        value={item.rate}
        min={min}
        max={max}
        step={item.step ?? 50}
        onChange={(rate) => onChangeRate(item.id, rate)}
        formatValue={format}
      />
    </div>
  );
}
