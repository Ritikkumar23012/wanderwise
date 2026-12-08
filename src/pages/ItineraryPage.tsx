import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  CloudSun,
  Compass,
  ListChecks,
  RefreshCw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { getDestinationById } from '@/data';
import { useTripStore } from '@/store/tripStore';
import { usePlaces, usePhotoSpots } from '@/hooks/usePlaces';
import { useWeather } from '@/hooks/useWeather';
import { useToast } from '@/hooks/useTheme';
import { useDocumentTitle } from '@/hooks/useCurrency';
import {
  buildSuggestedItinerary,
  placeStop,
  photoStop,
} from '@/services/itineraryService';
import { buildForecast } from '@/services/weatherService';
import { travelersCount } from '@/utils/budget';
import { tripDays } from '@/utils/date';
import { uid } from '@/utils/id';
import { buildPackingList } from '@/utils/packing';
import type { ItineraryStop } from '@/types';
import { Section } from '@/components/ui/Section';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton, SkeletonRows } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { WeatherStrip } from '@/components/itinerary/WeatherStrip';
import { PackingChecklist } from '@/components/itinerary/PackingChecklist';
import { DayCard, type StopCandidate } from '@/components/itinerary/DayCard';

export function ItineraryPage() {
  useDocumentTitle('Itinerary');
  const trip = useTripStore((state) => state.trip);
  const itinerary = useTripStore((state) => state.itinerary);
  const itineraryInitialized = useTripStore((state) => state.itineraryInitialized);
  const packing = useTripStore((state) => state.packing);
  const setItinerary = useTripStore((state) => state.setItinerary);
  const markInitialized = useTripStore((state) => state.markItineraryInitialized);
  const reorderStops = useTripStore((state) => state.reorderStops);
  const removeStop = useTripStore((state) => state.removeStop);
  const addStop = useTripStore((state) => state.addStop);
  const optimizeDay = useTripStore((state) => state.optimizeDay);
  const setPacking = useTripStore((state) => state.setPacking);
  const togglePacking = useTripStore((state) => state.togglePacking);
  const addPackingItem = useTripStore((state) => state.addPackingItem);
  const resetPacking = useTripStore((state) => state.resetPacking);
  const { toast } = useToast();

  const destination = getDestinationById(trip?.destinationId);
  const days = trip ? tripDays(trip) : 3;
  const travelers = trip ? travelersCount(trip) : 2;
  const placesState = usePlaces(destination);
  const photosState = usePhotoSpots(destination);
  const weatherState = useWeather(destination, trip?.startDate ?? '', days);
  const [generating, setGenerating] = useState(false);
  const autoRan = useRef(false);

  const forecast = useMemo(() => {
    if (weatherState.data && weatherState.data.length > 0) return weatherState.data;
    if (!destination || !trip) return [];
    return buildForecast(destination.id, trip.startDate, days);
  }, [destination, trip, days, weatherState.data]);

  const candidates = useMemo<StopCandidate[]>(() => {
    const list: StopCandidate[] = [];
    (placesState.data ?? []).forEach((place) => {
      list.push({
        id: `place-${place.id}`,
        label: `${place.name} · place`,
        stop: placeStop(place, travelers),
      });
    });
    (photosState.data ?? []).forEach((spot) => {
      list.push({
        id: `photo-${spot.id}`,
        label: `${spot.name} · photo spot`,
        stop: photoStop(spot, travelers),
      });
    });
    return list;
  }, [placesState.data, photosState.data, travelers]);

  const runGenerate = useCallback(
    async (quiet = false) => {
      if (!trip || !destination || !placesState.data || !photosState.data) return;
      setGenerating(true);
      try {
        // A tiny delay keeps the skeleton readable and mirrors a request.
        const draft = buildSuggestedItinerary({
          form: trip,
          destination,
          places: placesState.data,
          photoSpots: photosState.data,
          weather: forecast,
        });
        await new Promise((resolve) => setTimeout(resolve, 320));
        setItinerary(draft);
        markInitialized();
        toast(quiet ? 'Draft itinerary ready' : 'Itinerary rebuilt', {
          message: `${draft.length} days, ${draft.reduce((sum, day) => sum + day.stops.length, 0)} stops. Drag to reorder or optimise a day.`,
        });
      } catch {
        toast('Could not build the itinerary', {
          tone: 'error',
          message: 'Check your connection and try again.',
        });
      } finally {
        setGenerating(false);
      }
    },
    [
      trip,
      destination,
      placesState.data,
      photosState.data,
      forecast,
      setItinerary,
      markInitialized,
      toast,
    ],
  );

  useEffect(() => {
    if (autoRan.current) return;
    if (!trip || !destination) return;
    if (itineraryInitialized || itinerary.length > 0) return;
    if (!placesState.data || !photosState.data) return;
    autoRan.current = true;
    void runGenerate(true);
  }, [
    trip,
    destination,
    itineraryInitialized,
    itinerary.length,
    placesState.data,
    photosState.data,
    runGenerate,
  ]);

  useEffect(() => {
    if (destination && packing.length === 0) setPacking(buildPackingList(destination));
  }, [destination, packing.length, setPacking]);

  if (!trip || !destination) return null;

  const totalStops = itinerary.reduce((sum, day) => sum + day.stops.length, 0);
  const dataError = placesState.error ?? photosState.error;

  const handleAdd = (dayId: string, stop: ItineraryStop) => {
    addStop(dayId, { ...stop, id: uid('stop') });
    toast(`${stop.name} added`, { message: 'Times have been recalculated for that day.' });
  };

  return (
    <div className="space-y-6">
      <Section
        eyebrow={`${days}-day plan · ${destination.name}`}
        title="Your day-by-day itinerary"
        description="Drag stops into a better order, add places, and watch travel times update. Nothing is fixed until you save it."
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void runGenerate(false)}
              loading={generating}
              disabled={!placesState.data || !photosState.data}
              leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            >
              Regenerate
            </Button>
            <ButtonLink to="/trip/summary" variant="accent" size="sm">
              Finish trip
            </ButtonLink>
          </div>
        }
      />

      {dataError ? (
        <ErrorState
          message={dataError}
          onRetry={() => {
            placesState.reload();
            photosState.reload();
          }}
        />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Days', value: `${days}`, icon: CalendarDays },
          { label: 'Stops planned', value: `${totalStops}`, icon: ListChecks },
          {
            label: 'Packing progress',
            value: `${packing.filter((item) => item.checked).length}/${packing.length}`,
            icon: Sparkles,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="flex items-center gap-3 rounded-2xl border border-ink-900/[0.06] bg-white p-3.5 dark:border-white/10 dark:bg-ink-800/70"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-700/70 dark:text-sand-100/70">
                  {stat.label}
                </p>
                <p className="font-display text-lg font-extrabold text-ink-900 dark:text-white">
                  {stat.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <Card>
        <CardHeader
          icon={<CloudSun className="h-5 w-5" aria-hidden="true" />}
          title="Weather for your dates"
          description="A destination-aware forecast based on the month and typical patterns."
          action={<Badge tone="brand">{destination.bestTime}</Badge>}
        />
        <div className="mt-4">
          <WeatherStrip
            days={weatherState.data ?? forecast}
            loading={weatherState.loading && !weatherState.data}
          />
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          {generating && itinerary.length === 0 ? (
            <div className="space-y-3">
              <Skeleton className="h-28 w-full rounded-3xl" />
              <SkeletonRows count={2} />
              <Skeleton className="h-28 w-full rounded-3xl" />
            </div>
          ) : itinerary.length === 0 ? (
            <EmptyState
              icon={Compass}
              title="No itinerary yet"
              description="Generate a draft based on your interests, travel style and the weather, then drag stops until the day feels right."
              action={
                <Button
                  onClick={() => void runGenerate(false)}
                  loading={generating}
                  leftIcon={<Wand2 className="h-4 w-4" aria-hidden="true" />}
                >
                  Build my itinerary
                </Button>
              }
            />
          ) : (
            itinerary.map((day, index) => (
              <DayCard
                key={day.id}
                day={day}
                index={index}
                candidates={candidates}
                onReorder={reorderStops}
                onRemove={(dayId, stopId) => {
                  removeStop(dayId, stopId);
                  toast('Stop removed', { message: 'The rest of the day has been re-timed.' });
                }}
                onOptimize={(dayId) => {
                  optimizeDay(dayId);
                  toast('Day optimised', { message: 'Stops reordered by the shortest route.' });
                }}
                onAdd={handleAdd}
              />
            ))
          )}
        </div>

        <div className="space-y-5 xl:sticky xl:top-36 xl:self-start">
          <PackingChecklist
            items={packing}
            onToggle={togglePacking}
            onAdd={addPackingItem}
            onReset={() => {
              resetPacking();
              toast('Checklist reset', { message: 'Every item is unpacked again.' });
            }}
          />
        </div>
      </div>
    </div>
  );
}
