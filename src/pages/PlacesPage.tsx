import { useMemo, useState } from 'react';
import { MapPin, SlidersHorizontal } from 'lucide-react';
import { getDestinationById } from '@/data';
import { useTripStore } from '@/store/tripStore';
import { usePlaces } from '@/hooks/usePlaces';
import { useDocumentTitle } from '@/hooks/useCurrency';
import { filterPlaces, type PlaceFilters, type PlaceSort } from '@/services/placesService';
import { PLACE_CATEGORIES, PLACE_CATEGORY_META } from '@/utils/constants';
import type { PlaceCategory } from '@/types';
import { Section } from '@/components/ui/Section';
import { FilterBar } from '@/components/ui/FilterBar';
import { Slider } from '@/components/ui/Slider';
import { Select } from '@/components/ui/Select';
import { Toggle } from '@/components/ui/Toggle';
import { ChipGroup } from '@/components/ui/ChipGroup';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SkeletonGrid } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { PlaceCard } from '@/components/places/PlaceCard';
import { MapView } from '@/components/map/MapView';

const DEFAULT_FILTERS: PlaceFilters = {
  maxDistanceKm: 70,
  categories: [],
  fee: 'all',
  familyOnly: false,
  sortBy: 'popularity',
};

export function PlacesPage() {
  useDocumentTitle('Nearby places');
  const trip = useTripStore((state) => state.trip);
  const destination = getDestinationById(trip?.destinationId);
  const { data, loading, error, reload } = usePlaces(destination);
  const [filters, setFilters] = useState<PlaceFilters>(DEFAULT_FILTERS);

  const all = data ?? [];
  const filtered = useMemo(() => filterPlaces(all, filters), [all, filters]);

  const update = (patch: Partial<PlaceFilters>) =>
    setFilters((previous) => ({ ...previous, ...patch }));

  const clear = () => setFilters(DEFAULT_FILTERS);

  const markers = filtered.map((place) => ({
    id: place.id,
    lat: place.coords.lat,
    lng: place.coords.lng,
    label: place.name,
    subtitle: `${place.category} · ${place.distanceKm} km from town`,
    kind: 'pin' as const,
    tone: PLACE_CATEGORY_META[place.category].color,
  }));

  if (!trip || !destination) return null;

  return (
    <div className="space-y-6">
      <Section
        eyebrow={`Around ${destination.name}`}
        title="Places worth the detour"
        description="Filter by distance, category, entry fee and family-friendliness. The map follows every filter."
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-800 dark:bg-brand-500/15 dark:text-brand-100">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            {filtered.length} of {all.length} places
          </span>
        }
      />

      <FilterBar
        title="Filter nearby places"
        resultLabel={`${filtered.length} match${filtered.length === 1 ? '' : 'es'}`}
        onClear={clear}
      >
        <div className="grid gap-3 md:grid-cols-3">
          <Slider
            label="Distance from town"
            value={filters.maxDistanceKm ?? 70}
            min={0}
            max={70}
            step={1}
            onChange={(maxDistanceKm) => update({ maxDistanceKm })}
            formatValue={(value) => `${value} km`}
            hint="Drag to keep the day short"
          />
          <Select
            label="Sort by"
            value={filters.sortBy}
            onChange={(event) => update({ sortBy: event.target.value as PlaceSort })}
          >
            <option value="popularity">Most popular</option>
            <option value="distance">Closest first</option>
            <option value="cost">Cheapest entry</option>
          </Select>
          <Select
            label="Entry fee"
            value={filters.fee}
            onChange={(event) => update({ fee: event.target.value as PlaceFilters['fee'] })}
          >
            <option value="all">Any entry fee</option>
            <option value="free">Free only</option>
            <option value="paid">Paid only</option>
          </Select>
        </div>
        <div className="mt-4 flex flex-col gap-3 border-t border-ink-900/[0.06] pt-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-700/70 dark:text-sand-100/70">
              Categories
            </p>
            <ChipGroup<PlaceCategory>
              ariaLabel="Place categories"
              options={PLACE_CATEGORIES.map((category) => ({
                value: category,
                label: PLACE_CATEGORY_META[category].label,
              }))}
              value={(filters.categories ?? []) as PlaceCategory[]}
              onChange={(categories) => update({ categories })}
              size="sm"
            />
          </div>
          <div className="sm:w-56">
            <Toggle
              label="Family friendly only"
              description="Skip anything better suited to adults"
              checked={Boolean(filters.familyOnly)}
              onChange={(familyOnly) => update({ familyOnly })}
            />
          </div>
        </div>
      </FilterBar>

      {loading ? (
        <SkeletonGrid count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No places match those filters"
          description="Widen the distance or remove a category. The sample catalogue has plenty within 20 km."
          action={<Button onClick={clear}>Clear filters</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="grid gap-4 sm:grid-cols-2">
            {filtered.map((place) => (
              <PlaceCard key={place.id} place={place} />
            ))}
          </div>
          <div className="lg:sticky lg:top-36 lg:self-start">
            <MapView
              markers={markers}
              center={destination.coords}
              height={520}
              ariaLabel={`Map of nearby places around ${destination.name}`}
            />
            <p className="mt-2 text-center text-[11px] text-ink-700/70 dark:text-sand-100/70">
              Pins show every place that passes your filters.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
