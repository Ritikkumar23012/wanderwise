import { Clock, IndianRupee, MapPin, Star, Users } from 'lucide-react';
import type { Place } from '@/types';
import { PLACE_CATEGORY_META } from '@/utils/constants';
import { img } from '@/utils/image';
import { formatDistance } from '@/utils/geo';
import { Badge } from '@/components/ui/Badge';

export function PlaceCard({ place }: { place: Place }) {
  const meta = PLACE_CATEGORY_META[place.category];
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-ink-900/[0.06] bg-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-card dark:border-white/10 dark:bg-ink-800/80">
      <div className="relative h-40 overflow-hidden">
        <img
          src={img(place.image, 800, 520)}
          alt={place.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/60 via-transparent to-transparent" />
        <span
          className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset"
          style={{
            backgroundColor: `${meta.color}22`,
            color: meta.color,
            borderColor: `${meta.color}55`,
            backdropFilter: 'blur(8px)',
          }}
        >
          {meta.label}
        </span>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-bold text-ink-900 backdrop-blur dark:bg-ink-900/80 dark:text-white">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
          {place.rating.toFixed(1)}
        </span>
        <h3 className="absolute inset-x-3 bottom-2.5 font-display text-base font-bold leading-tight text-white">
          {place.name}
        </h3>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="line-clamp-2 text-xs leading-relaxed text-ink-700/70 dark:text-sand-100/70">
          {place.description}
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-xl bg-sand-50 p-2 dark:bg-white/[0.04]">
            <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              Distance
            </dt>
            <dd className="mt-0.5 font-bold text-ink-800 dark:text-sand-100">
              {formatDistance(place.distanceKm)}
            </dd>
          </div>
          <div className="rounded-xl bg-sand-50 p-2 dark:bg-white/[0.04]">
            <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Travel
            </dt>
            <dd className="mt-0.5 font-bold text-ink-800 dark:text-sand-100">
              {place.travelTimeMinutes} min
            </dd>
          </div>
          <div className="rounded-xl bg-sand-50 p-2 dark:bg-white/[0.04]">
            <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
              <IndianRupee className="h-3 w-3" aria-hidden="true" />
              Entry
            </dt>
            <dd className="mt-0.5 font-bold text-ink-800 dark:text-sand-100">
              {place.entryFee === 0 ? 'Free' : `₹${place.entryFee}`}
            </dd>
          </div>
          <div className="rounded-xl bg-sand-50 p-2 dark:bg-white/[0.04]">
            <dt className="text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
              Best time
            </dt>
            <dd className="mt-0.5 font-bold text-ink-800 dark:text-sand-100">{place.bestTime}</dd>
          </div>
        </dl>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {place.familyFriendly ? (
            <Badge tone="success" icon={<Users className="h-3 w-3" />}>
              Family friendly
            </Badge>
          ) : (
            <Badge tone="warning">Adults /older kids</Badge>
          )}
          <Badge tone="neutral">{place.popularity}% recommend</Badge>
        </div>
      </div>
    </article>
  );
}
