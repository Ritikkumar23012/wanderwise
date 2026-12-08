import { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  GripVertical,
  MapPin,
  Plus,
  Trash2,
  Wand2,
} from 'lucide-react';
import type { ItineraryDay, ItineraryStop } from '@/types';
import { durationLabel, formatDateShort, timeLabel } from '@/utils/date';
import { dayLoadMinutes, isDayOverpacked } from '@/utils/itinerary';
import { img } from '@/utils/image';
import { useCurrency } from '@/hooks/useCurrency';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { cn } from '@/utils/cn';

export interface StopCandidate {
  id: string;
  label: string;
  stop: ItineraryStop;
}

interface DayCardProps {
  day: ItineraryDay;
  index: number;
  candidates: StopCandidate[];
  onReorder: (dayId: string, from: number, to: number) => void;
  onRemove: (dayId: string, stopId: string) => void;
  onOptimize: (dayId: string) => void;
  onAdd: (dayId: string, stop: ItineraryStop) => void;
}

export function DayCard({
  day,
  index,
  candidates,
  onReorder,
  onRemove,
  onOptimize,
  onAdd,
}: DayCardProps) {
  const { format } = useCurrency();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [pending, setPending] = useState('');
  const overpacked = isDayOverpacked(day);

  const addable = candidates.filter(
    (candidate) => !day.stops.some((stop) => stop.refId === candidate.stop.refId),
  );

  const add = () => {
    const candidate = candidates.find((item) => item.id === pending);
    if (!candidate) return;
    onAdd(day.id, candidate.stop);
    setPending('');
  };

  return (
    <article className="rounded-3xl border border-ink-900/[0.06] bg-white p-4 shadow-sm dark:border-white/10 dark:bg-ink-800/80 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white">
            <span className="text-[8px] font-bold uppercase leading-none tracking-widest text-white/90">
              Day
            </span>
            <span className="font-display text-sm font-extrabold leading-tight">{index + 1}</span>
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-700/70 dark:text-sand-100/70">
              {formatDateShort(day.date)}
            </p>
            <h3 className="font-display text-lg font-bold leading-tight text-ink-900 dark:text-white">
              {day.title}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <Badge tone="neutral" icon={<Clock className="h-3 w-3" />}>
                {durationLabel(dayLoadMinutes(day))} active
              </Badge>
              <Badge tone="neutral">{day.stops.length} stops</Badge>
              {day.weather ? (
                <Badge tone="brand">
                  {day.weather.highC}° / {day.weather.lowC}° · {day.weather.precipitationChance}% rain
                </Badge>
              ) : null}
            </div>
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onOptimize(day.id)}
          leftIcon={<Wand2 className="h-4 w-4" aria-hidden="true" />}
        >
          Optimise order
        </Button>
      </div>

      {overpacked ? (
        <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-100">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <p>
            <span className="font-bold">This day is packed.</span> More than four stops or 9.5
            hours of movement. Move one to another day or drop the lowest priority stop.
          </p>
        </div>
      ) : null}

      {day.stops.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-ink-900/15 px-4 py-6 text-center text-xs text-ink-700/70 dark:border-white/15 dark:text-sand-100/70">
          No stops yet. Add one from the list below.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {day.stops.map((stop, stopIndex) => {
            const photo = stop.kind === 'photo';
            return (
              <li
                key={stop.id}
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = 'move';
                  setDragIndex(stopIndex);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setOverIndex(stopIndex);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragIndex !== null && dragIndex !== stopIndex) {
                    onReorder(day.id, dragIndex, stopIndex);
                  }
                  setDragIndex(null);
                  setOverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setOverIndex(null);
                }}
                className={cn(
                  'flex items-start gap-2.5 rounded-2xl border bg-white p-2.5 transition dark:bg-ink-900/40 sm:p-3',
                  dragIndex === stopIndex
                    ? 'border-brand-400 opacity-60'
                    : 'border-ink-900/[0.06] dark:border-white/10',
                  overIndex === stopIndex && dragIndex !== stopIndex
                    ? 'border-brand-500 ring-2 ring-brand-500/20'
                    : '',
                )}
              >
                <span
                  className="mt-0.5 hidden cursor-grab text-ink-700/30 active:cursor-grabbing dark:text-sand-100/25 sm:block"
                  aria-hidden="true"
                >
                  <GripVertical className="h-4 w-4" />
                </span>
                <img
                  src={img(stop.image, 120, 120)}
                  alt=""
                  loading="lazy"
                  className="h-12 w-12 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="rounded-md bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
                      {timeLabel(stop.timeSlot)}
                    </span>
                    <p className="truncate text-sm font-bold text-ink-900 dark:text-white">
                      {stop.name}
                    </p>
                    {photo ? (
                      <Badge tone="sunset" icon={<Camera className="h-3 w-3" />}>
                        Photo
                      </Badge>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {stop.category}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-ink-700/70 dark:text-sand-100/70">
                    {durationLabel(stop.durationMinutes)} visit
                    {stop.travelMinutesFromPrev > 0
                      ? ` · ${stop.travelMinutesFromPrev} min travel`
                      : ' · start of day'}
                    {stop.cost > 0 ? ` · ${format(stop.cost)} entry` : ' · free'}
                  </p>
                  {stop.notes ? (
                    <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-ink-700/70 dark:text-sand-100/70">
                      {stop.notes}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-col gap-0.5">
                  <button
                    type="button"
                    aria-label={`Move ${stop.name} up`}
                    disabled={stopIndex === 0}
                    onClick={() => onReorder(day.id, stopIndex, stopIndex - 1)}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-ink-700/70 transition hover:bg-ink-900/5 hover:text-ink-900 disabled:opacity-25 dark:text-sand-100/70 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${stop.name} down`}
                    disabled={stopIndex === day.stops.length - 1}
                    onClick={() => onReorder(day.id, stopIndex, stopIndex + 1)}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-ink-700/70 transition hover:bg-ink-900/5 hover:text-ink-900 disabled:opacity-25 dark:text-sand-100/70 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${stop.name}`}
                    onClick={() => onRemove(day.id, stop.id)}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-rose-500/70 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-ink-900/[0.06] pt-3 dark:border-white/10">
        <Select
          label="Add a stop"
          value={pending}
          onChange={(event) => setPending(event.target.value)}
          wrapperClassName="min-w-[200px] flex-1"
        >
          <option value="">Choose a place or photo spot…</option>
          {addable.map((candidate) => (
            <option key={candidate.id} value={candidate.id}>
              {candidate.label}
            </option>
          ))}
        </Select>
        <Button
          size="sm"
          onClick={add}
          disabled={!pending}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          Add
        </Button>
      </div>
    </article>
  );
}
