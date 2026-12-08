import { Camera, Clock, Flame, Plane, Sparkles, Star, Ticket, Triangle } from 'lucide-react';
import type { PhotoSpot } from '@/types';
import { CROWD_META } from '@/utils/constants';
import { img } from '@/utils/image';
import { Badge } from '@/components/ui/Badge';

export function PhotoCard({ spot, onOpen }: { spot: PhotoSpot; onOpen: (spot: PhotoSpot) => void }) {
  const crowd = CROWD_META[spot.crowdLevel];
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-ink-900/[0.06] bg-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-card dark:border-white/10 dark:bg-ink-800/80">
      <button
        type="button"
        onClick={() => onOpen(spot)}
        className="relative block h-52 w-full overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-inset"
      >
        <img
          src={img(spot.image, 900, 620)}
          alt={spot.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/80 via-ink-900/10 to-transparent" />
        <div className="absolute inset-x-3 bottom-3">
          <div className="mb-1.5 flex flex-wrap gap-1.5">
            <Badge tone="sunset" className="bg-sunset-700 text-white ring-0">
              {spot.bestTimeOfDay}
            </Badge>
            {spot.hiddenGem ? (
              <Badge tone="neutral" className="bg-white/15 text-white ring-white/25 backdrop-blur">
                Hidden gem
              </Badge>
            ) : null}
            {spot.instagramFavorite ? (
              <Badge tone="neutral" className="bg-white/15 text-white ring-white/25 backdrop-blur">
                Instagram favourite
              </Badge>
            ) : null}
          </div>
          <h3 className="font-display text-lg font-bold leading-tight text-white drop-shadow">
            {spot.name}
          </h3>
        </div>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-bold text-ink-900 backdrop-blur">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
          {spot.rating.toFixed(1)}
        </span>
      </button>
      <div className="flex flex-1 flex-col p-4">
        <p className="line-clamp-2 text-xs leading-relaxed text-ink-700/70 dark:text-sand-100/70">
          {spot.whyGreat}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {spot.genres.slice(0, 3).map((genre) => (
            <Badge key={genre} tone="neutral">
              {genre}
            </Badge>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-xl bg-sand-50 p-2 dark:bg-white/[0.04]">
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Best season
            </p>
            <p className="mt-0.5 font-bold text-ink-800 dark:text-sand-100">{spot.bestSeason}</p>
          </div>
          <div className="rounded-xl bg-sand-50 p-2 dark:bg-white/[0.04]">
            <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
              <Ticket className="h-3 w-3" aria-hidden="true" />
              Entry
            </p>
            <p className="mt-0.5 font-bold text-ink-800 dark:text-sand-100">
              {spot.entryFee === 0 ? 'Free' : `₹${spot.entryFee}`}
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Badge tone="neutral" icon={<Flame className="h-3 w-3" />} className={crowd.tone}>
            {crowd.label}
          </Badge>
          <Badge tone={spot.tripodAllowed ? 'success' : 'warning'}>
            {spot.tripodAllowed ? 'Tripod OK' : 'No tripod'}
          </Badge>
          <Badge tone={spot.droneAllowed ? 'success' : 'warning'}>
            {spot.droneAllowed ? 'Drone OK' : 'No drone'}
          </Badge>
        </div>
        <button
          type="button"
          onClick={() => onOpen(spot)}
          className="mt-3 inline-flex items-center gap-1.5 self-start rounded-full px-2 py-1 text-xs font-bold text-brand-700 transition hover:bg-brand-50 dark:text-brand-200 dark:hover:bg-brand-500/15"
        >
          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
          Shooting notes
          <Sparkles className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

export function PhotoSpotDetails({ spot }: { spot: PhotoSpot }) {
  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl">
        <img
          src={img(spot.image, 1200, 700)}
          alt={spot.name}
          className="h-56 w-full object-cover sm:h-64"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/70 to-transparent" />
        <div className="absolute inset-x-4 bottom-3">
          <div className="flex flex-wrap gap-1.5">
            {spot.genres.map((genre) => (
              <Badge key={genre} tone="neutral" className="bg-white/15 text-white ring-white/25">
                {genre}
              </Badge>
            ))}
          </div>
          <p className="mt-2 font-display text-xl font-bold text-white">{spot.name}</p>
        </div>
      </div>
      <p className="text-sm leading-relaxed text-ink-700/75 dark:text-sand-100/70">
        {spot.whyGreat}
      </p>
      <div className="rounded-2xl bg-sunset-50 p-3.5 dark:bg-sunset-500/10">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-sunset-700 dark:text-sunset-200">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Pro tip
        </p>
        <p className="mt-1 text-sm leading-relaxed text-sunset-900 dark:text-sunset-100/90">
          {spot.proTip}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        <div className="rounded-xl border border-ink-900/[0.06] p-2.5 dark:border-white/10">
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
            Best time
          </dt>
          <dd className="mt-0.5 font-bold text-ink-800 dark:text-sand-100">{spot.bestTimeOfDay}</dd>
        </div>
        <div className="rounded-xl border border-ink-900/[0.06] p-2.5 dark:border-white/10">
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
            Crowd
          </dt>
          <dd className={`mt-0.5 font-bold ${CROWD_META[spot.crowdLevel].tone}`}>
            {CROWD_META[spot.crowdLevel].label}
          </dd>
        </div>
        <div className="rounded-xl border border-ink-900/[0.06] p-2.5 dark:border-white/10">
          <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
            <Triangle className="h-3 w-3" aria-hidden="true" />
            Tripod
          </dt>
          <dd className="mt-0.5 font-bold text-ink-800 dark:text-sand-100">
            {spot.tripodAllowed ? 'Allowed' : 'Not allowed'}
          </dd>
        </div>
        <div className="rounded-xl border border-ink-900/[0.06] p-2.5 dark:border-white/10">
          <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
            <Plane className="h-3 w-3" aria-hidden="true" />
            Drone
          </dt>
          <dd className="mt-0.5 font-bold text-ink-800 dark:text-sand-100">
            {spot.droneAllowed ? 'Allowed' : 'Not allowed'}
          </dd>
        </div>
      </dl>
      <a
        href={`https://www.openstreetmap.org/?mlat=${spot.coords.lat}&mlon=${spot.coords.lng}#map=16/${spot.coords.lat}/${spot.coords.lng}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:underline dark:text-brand-200"
      >
        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
        Open location in OpenStreetMap
      </a>
    </div>
  );
}
