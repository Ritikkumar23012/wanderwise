import { CalendarDays, MapPin, Sparkles, Wallet } from 'lucide-react';
import type { Destination } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useCurrency } from '@/hooks/useCurrency';
import { INTEREST_META } from '@/utils/constants';
import { img } from '@/utils/image';

interface DestinationCardProps {
  destination: Destination;
  onSelect: (destination: Destination) => void;
}

export function DestinationCard({ destination, onSelect }: DestinationCardProps) {
  const { format } = useCurrency();
  return (
    <article className="group flex w-[280px] flex-col overflow-hidden rounded-3xl border border-ink-900/[0.06] bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift dark:border-white/10 dark:bg-ink-800/85 sm:w-[320px]">
      <div className="relative h-48 overflow-hidden">
        <img
          src={img(destination.heroImage, 900, 600)}
          alt={`${destination.name}, ${destination.state}`}
          loading="lazy"
          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/75 via-transparent to-transparent" />
        <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
          <div>
            <h3 className="font-display text-xl font-bold text-white">{destination.name}</h3>
            <p className="flex items-center gap-1 text-xs text-white/90">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {destination.state}
            </p>
          </div>
          <Badge tone="sunset" className="bg-white/15 text-white ring-white/25 backdrop-blur">
            {destination.idealDays} day plan
          </Badge>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-sm leading-relaxed text-ink-700/70 dark:text-sand-100/70">
          {destination.tagline}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {destination.tags.slice(0, 3).map((tag) => (
            <Badge key={tag} tone="neutral">
              {INTEREST_META[tag].label}
            </Badge>
          ))}
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-sand-50 p-2.5 dark:bg-white/5">
            <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
              <CalendarDays className="h-3 w-3" aria-hidden="true" />
              Best time
            </dt>
            <dd className="mt-0.5 font-semibold text-ink-800 dark:text-sand-100">
              {destination.bestTime}
            </dd>
          </div>
          <div className="rounded-xl bg-sand-50 p-2.5 dark:bg-white/5">
            <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
              <Wallet className="h-3 w-3" aria-hidden="true" />
              Stays from
            </dt>
            <dd className="mt-0.5 font-semibold text-ink-800 dark:text-sand-100">
              {format(destination.stayPerNight.budget)}/night
            </dd>
          </div>
        </dl>
        <Button
          className="mt-4"
          variant="secondary"
          fullWidth
          leftIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
          onClick={() => onSelect(destination)}
        >
          Plan this trip
        </Button>
      </div>
    </article>
  );
}
