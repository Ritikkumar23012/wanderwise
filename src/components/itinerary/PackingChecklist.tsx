import { useMemo, useState } from 'react';
import { Check, Plus, RotateCcw } from 'lucide-react';
import type { PackingItem } from '@/types';
import { Card, CardHeader } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn } from '@/utils/cn';

interface PackingChecklistProps {
  items: PackingItem[];
  onToggle: (id: string) => void;
  onAdd: (label: string) => void;
  onReset: () => void;
}

export function PackingChecklist({ items, onToggle, onAdd, onReset }: PackingChecklistProps) {
  const [label, setLabel] = useState('');
  const groups = useMemo(() => {
    const map = new Map<string, PackingItem[]>();
    items.forEach((item) => {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    });
    return [...map.entries()];
  }, [items]);

  const checked = items.filter((item) => item.checked).length;
  const percent = items.length > 0 ? Math.round((checked / items.length) * 100) : 0;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!label.trim()) return;
    onAdd(label);
    setLabel('');
  };

  return (
    <Card>
      <CardHeader
        title="Packing checklist"
        description={`${checked} of ${items.length} packed`}
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
          >
            Reset
          </Button>
        }
      />
      <ProgressBar
        className="mt-3"
        value={checked}
        max={Math.max(1, items.length)}
        label="Packing progress"
      />
      <p className="mt-1 text-right text-[11px] font-semibold text-ink-700/70 dark:text-sand-100/70">
        {percent}%
      </p>

      <div className="mt-3 max-h-[520px] space-y-4 overflow-y-auto pr-1">
        {groups.map(([category, categoryItems]) => (
          <div key={category}>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-700/70 dark:text-sand-100/70">
              {category}
            </p>
            <ul className="mt-1.5 space-y-1">
              {categoryItems.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.checked}
                    onClick={() => onToggle(item.id)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-1.5 py-1.5 text-left transition hover:bg-sand-50 dark:hover:bg-white/5"
                  >
                    <span
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition',
                        item.checked
                          ? 'border-brand-600 bg-brand-600 text-white'
                          : 'border-ink-900/20 bg-white dark:border-white/25 dark:bg-transparent',
                      )}
                    >
                      {item.checked ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : null}
                    </span>
                    <span
                      className={cn(
                        'text-xs',
                        item.checked
                          ? 'text-ink-700/70 line-through dark:text-sand-100/70'
                          : 'text-ink-800 dark:text-sand-100',
                      )}
                    >
                      {item.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="mt-4 border-t border-ink-900/[0.06] pt-3 dark:border-white/10">
        <div className="flex items-end gap-2">
          <Input
            label="Add an item"
            placeholder="e.g. Reusable coffee cup"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            className="h-10 py-2"
          />
          <Button
            type="submit"
            size="icon"
            aria-label="Add packing item"
            disabled={!label.trim()}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </form>
    </Card>
  );
}
