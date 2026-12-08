import { useMemo, useState } from 'react';
import { Camera, SlidersHorizontal } from 'lucide-react';
import { getDestinationById } from '@/data';
import { useTripStore } from '@/store/tripStore';
import { usePhotoSpots } from '@/hooks/usePlaces';
import { useDocumentTitle } from '@/hooks/useCurrency';
import { filterPhotoSpots, type PhotoFilters } from '@/services/photoSpotsService';
import { PHOTO_GENRES, CROWD_META } from '@/utils/constants';
import type { PhotoGenre, PhotoSpot } from '@/types';
import { Section } from '@/components/ui/Section';
import { FilterBar } from '@/components/ui/FilterBar';
import { ChipGroup } from '@/components/ui/ChipGroup';
import { Toggle } from '@/components/ui/Toggle';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SkeletonGrid } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { PhotoCard, PhotoSpotDetails } from '@/components/photos/PhotoCard';
import { MapView } from '@/components/map/MapView';

const DEFAULT_FILTERS: PhotoFilters = {
  genres: [],
  onlyInstagram: false,
  onlyHidden: false,
  onlyFree: false,
};

export function PhotosPage() {
  useDocumentTitle('Photo spots');
  const trip = useTripStore((state) => state.trip);
  const destination = getDestinationById(trip?.destinationId);
  const { data, loading, error, reload } = usePhotoSpots(destination);
  const [filters, setFilters] = useState<PhotoFilters>(DEFAULT_FILTERS);
  const [active, setActive] = useState<PhotoSpot | null>(null);

  const all = data ?? [];
  const filtered = useMemo(() => filterPhotoSpots(all, filters), [all, filters]);

  const update = (patch: Partial<PhotoFilters>) =>
    setFilters((previous) => ({ ...previous, ...patch }));

  const clear = () => setFilters(DEFAULT_FILTERS);

  const markers = filtered.map((spot) => ({
    id: spot.id,
    lat: spot.coords.lat,
    lng: spot.coords.lng,
    label: spot.name,
    subtitle: `${spot.bestTimeOfDay} · ${CROWD_META[spot.crowdLevel].label}`,
    kind: 'camera' as const,
    tone: '#f97316',
  }));

  if (!trip || !destination) return null;

  return (
    <div className="space-y-6">
      <Section
        eyebrow={`Shot list for ${destination.name}`}
        title="Photo spots with the timing built in"
        description="Golden-hour windows, crowd levels, tripod rules and the exact angle to shoot from."
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sunset-50 px-3 py-1.5 text-xs font-bold text-sunset-800 dark:bg-sunset-500/15 dark:text-sunset-100">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            {filtered.length} of {all.length} spots
          </span>
        }
      />

      <FilterBar
        title="Filter photo spots"
        resultLabel={`${filtered.length} spot${filtered.length === 1 ? '' : 's'}`}
        onClear={clear}
      >
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
          Genre
        </p>
        <ChipGroup<PhotoGenre>
          ariaLabel="Photo genres"
          options={PHOTO_GENRES.map((genre) => ({ value: genre, label: genre }))}
          value={(filters.genres ?? []) as PhotoGenre[]}
          onChange={(genres) => update({ genres })}
          size="sm"
        />
        <div className="mt-4 grid gap-3 border-t border-ink-900/[0.06] pt-3 dark:border-white/10 sm:grid-cols-3">
          <Toggle
            label="Instagram favourites"
            checked={Boolean(filters.onlyInstagram)}
            onChange={(onlyInstagram) => update({ onlyInstagram })}
          />
          <Toggle
            label="Hidden gems only"
            checked={Boolean(filters.onlyHidden)}
            onChange={(onlyHidden) => update({ onlyHidden })}
          />
          <Toggle
            label="Free to shoot"
            checked={Boolean(filters.onlyFree)}
            onChange={(onlyFree) => update({ onlyFree })}
          />
        </div>
      </FilterBar>

      {loading ? (
        <SkeletonGrid count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Camera}
          title="No photo spots match"
          description="Try clearing a genre or turning off the hidden-gem filter."
          action={<Button onClick={clear}>Clear filters</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="grid gap-4 sm:grid-cols-2">
            {filtered.map((spot) => (
              <PhotoCard key={spot.id} spot={spot} onOpen={setActive} />
            ))}
          </div>
          <div className="lg:sticky lg:top-36 lg:self-start">
            <MapView
              markers={markers}
              center={destination.coords}
              height={520}
              ariaLabel={`Map of photo spots around ${destination.name}`}
            />
            <p className="mt-2 text-center text-[11px] text-ink-700/70 dark:text-sand-100/70">
              Orange pins are photo spots. Tap one, then open the card for shooting notes.
            </p>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(active)}
        onClose={() => setActive(null)}
        title={active?.name ?? 'Photo spot'}
        description={
          active
            ? `${active.bestTimeOfDay} · ${active.bestSeason} · ${CROWD_META[active.crowdLevel].label}`
            : undefined
        }
        size="lg"
      >
        {active ? <PhotoSpotDetails spot={active} /> : null}
      </Modal>
    </div>
  );
}
