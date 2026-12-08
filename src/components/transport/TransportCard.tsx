import { useState } from 'react';
import { ChevronDown, CircleCheck, CircleX, Clock, Sparkles, Star } from 'lucide-react';
import type { TransportOption } from '@/types';
import { formatCurrency } from '@/utils/currency';
import { durationLabel } from '@/utils/date';
import { perPersonRange } from '@/utils/transport';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { StepList } from '@/components/transport/StepList';
import { TRANSPORT_ICON } from '@/components/transport/modeMeta';
import { cn } from '@/utils/cn';

interface TransportCardProps {
  option: TransportOption;
  travelers: number;
  selected: boolean;
  onSelect: (option: TransportOption) => void;
}

function ComfortDots({ value }: { value: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`Comfort ${value} out of 5`}
      title={`Comfort ${value}/5`}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={cn(
            'h-3 w-3',
            index < value
              ? 'fill-amber-400 text-amber-400'
              : 'fill-transparent text-ink-900/15 dark:text-white/20',
          )}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function TransportCard({ option, travelers, selected, onSelect }: TransportCardProps) {
  const [open, setOpen] = useState(false);
  const Icon = TRANSPORT_ICON[option.mode];
  const [perPersonMin, perPersonMax] = perPersonRange(option, travelers);
  const totalMin = option.pricing === 'perVehicle' ? option.priceMin : option.priceMin * travelers;
  const totalMax = option.pricing === 'perVehicle' ? option.priceMax : option.priceMax * travelers;

  return (
    <article
      className={cn(
        'rounded-3xl border bg-white p-4 shadow-sm transition dark:bg-ink-800/80 sm:p-5',
        selected
          ? 'border-brand-500 ring-2 ring-brand-500/25 dark:border-brand-400'
          : 'border-ink-900/[0.07] hover:border-brand-300 dark:border-white/10 dark:hover:border-brand-400/40',
      )}
      aria-label={`${option.label} option`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
              selected
                ? 'bg-brand-600 text-white'
                : 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200',
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-lg font-bold leading-tight text-ink-900 dark:text-white">
                {option.label}
              </h3>
              {option.recommended ? (
                <Badge tone="sunset" icon={<Sparkles className="h-3 w-3" />}>
                  Recommended
                </Badge>
              ) : null}
              {selected ? <Badge tone="brand">Selected</Badge> : null}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-700/70 dark:text-sand-100/70">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {durationLabel(option.durationMinutes)}
              </span>
              <span>{option.distanceKm} km</span>
              <ComfortDots value={option.comfort} />
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="font-display text-lg font-extrabold leading-tight text-ink-900 dark:text-white">
            {formatCurrency(totalMin)}–{formatCurrency(totalMax)}
          </p>
          <p className="text-[11px] font-medium text-ink-700/70 dark:text-sand-100/70">
            {option.pricing === 'perVehicle'
              ? `total · ${formatCurrency(perPersonMin)}–${formatCurrency(perPersonMax)} pp`
              : `for ${travelers} traveller${travelers > 1 ? 's' : ''}`}
          </p>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <ul className="space-y-1.5">
          {option.pros.slice(0, 2).map((pro) => (
            <li
              key={pro}
              className="flex items-start gap-1.5 text-xs text-ink-700/75 dark:text-sand-100/70"
            >
              <CircleCheck
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              {pro}
            </li>
          ))}
        </ul>
        <ul className="space-y-1.5">
          {option.cons.slice(0, 2).map((con) => (
            <li
              key={con}
              className="flex items-start gap-1.5 text-xs text-ink-700/70 dark:text-sand-100/70"
            >
              <CircleX
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500/80 dark:text-rose-300/80"
                aria-hidden="true"
              />
              {con}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-sand-50 px-3 py-2 text-[11px] dark:bg-white/[0.04]">
        <span className="font-bold text-ink-800 dark:text-sand-100">Best for</span>
        <span className="text-ink-700/70 dark:text-sand-100/70">{option.bestFor}</span>
        <span className="ml-auto hidden text-ink-700/70 dark:text-sand-100/70 sm:block">
          {option.frequency}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          variant={selected ? 'secondary' : 'primary'}
          size="sm"
          onClick={() => onSelect(option)}
          aria-pressed={selected}
        >
          {selected ? 'Selected' : 'Choose this option'}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={`steps-${option.id}`}
          rightIcon={
            <ChevronDown
              className={cn('h-4 w-4 transition-transform', open && 'rotate-180')}
              aria-hidden="true"
            />
          }
        >
          {open ? 'Hide route' : 'Step-by-step route'}
        </Button>
      </div>

      {open ? (
        <div
          id={`steps-${option.id}`}
          className="mt-4 rounded-2xl border border-ink-900/[0.06] bg-sand-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]"
        >
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
            {option.direction === 'going' ? 'Getting there' : 'Getting home'}
          </p>
          <StepList steps={option.steps} />
        </div>
      ) : null}
    </article>
  );
}
