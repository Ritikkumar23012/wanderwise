import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  ChevronRight,
  Compass,
  Flame,
  Landmark,
  Loader2,
  MapPin,
  MapPinned,
  Mountain,
  Search,
  ShoppingBag,
  Sparkles,
  Trees,
  UtensilsCrossed,
  Waves,
  Eye,
  type LucideIcon,
} from 'lucide-react';
import type { FeatureCollection } from 'geojson';
import type { GeocodeResult } from '@/types';
import {
  INDIA_REGIONS,
  getIndiaStateById,
  indiaPlaceCount,
  indiaStates,
  type IndiaRegion,
  type IndiaState,
} from '@/data/indiaStates';
import { getDestinationById } from '@/data';
import { registerDestination } from '@/data/liveDestinations';
import { getLiveDestination } from '@/services/destinationService';
import { buildEstimatedDestination } from '@/services/liveFallback';
import { useTripStore } from '@/store/tripStore';
import { useToast } from '@/hooks/useTheme';
import { useDocumentTitle } from '@/hooks/useCurrency';
import { IndiaStateMap } from '@/components/explore/IndiaStateMap';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { cn } from '@/utils/cn';

const CATEGORY_ICON: Record<string, LucideIcon> = {
  History: Landmark,
  Nature: Trees,
  Spiritual: Flame,
  Shopping: ShoppingBag,
  Adventure: Mountain,
  Beach: Waves,
  Food: UtensilsCrossed,
  Photography: Camera,
  Viewpoint: Eye,
};

const QUICK_STATES = ['rajasthan', 'kerala', 'ladakh', 'goa', 'uttar-pradesh', 'tamil-nadu'];

const REGION_TONE: Record<IndiaRegion, string> = {
  North: 'bg-sky-50 text-sky-800 dark:bg-sky-400/10 dark:text-sky-200',
  South: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-200',
  East: 'bg-amber-50 text-amber-800 dark:bg-amber-400/10 dark:text-amber-200',
  West: 'bg-orange-50 text-orange-800 dark:bg-orange-400/10 dark:text-orange-200',
  Central: 'bg-violet-50 text-violet-800 dark:bg-violet-400/10 dark:text-violet-200',
  Northeast: 'bg-teal-50 text-teal-800 dark:bg-teal-400/10 dark:text-teal-200',
};

export function ExploreIndiaPage() {
  useDocumentTitle('Explore India, state by state');
  const navigate = useNavigate();
  const { toast } = useToast();
  const setDraft = useTripStore((state) => state.setDraft);

  const [params] = useSearchParams();
  const initialState = getIndiaStateById(params.get('state'));
  const initialRegion = params.get('region');

  const [geo, setGeo] = useState<FeatureCollection | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(initialState?.id ?? null);
  const [focus, setFocus] = useState<{ lat: number; lng: number } | null>(
    initialState ? { lat: initialState.hub.lat, lng: initialState.hub.lng } : null,
  );
  const [region, setRegion] = useState<IndiaRegion | 'All'>(
    INDIA_REGIONS.includes(initialRegion as IndiaRegion)
      ? (initialRegion as IndiaRegion)
      : 'All',
  );
  const [query, setQuery] = useState('');
  const [planning, setPlanning] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    import('@/data/indiaStatesGeo.json')
      .then((module) => {
        if (!cancelled) setGeo(module.default as unknown as FeatureCollection);
      })
      .catch(() => {
        if (!cancelled) setGeo(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selected = useMemo(
    () => indiaStates.find((state) => state.id === selectedId),
    [selectedId],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return indiaStates.filter((state) => {
      if (region !== 'All' && state.region !== region) return false;
      if (!needle) return true;
      return (
        state.name.toLowerCase().includes(needle) ||
        state.hub.name.toLowerCase().includes(needle) ||
        state.places.some(
          (place) =>
            place.name.toLowerCase().includes(needle) ||
            place.city.toLowerCase().includes(needle),
        )
      );
    });
  }, [query, region]);

  const selectState = useCallback((state: IndiaState) => {
    setSelectedId(state.id);
    setFocus({ lat: state.hub.lat, lng: state.hub.lng });
  }, []);

  const selectByIso = useCallback(
    (iso: string) => {
      const state = indiaStates.find((item) => item.iso === iso);
      if (state) selectState(state);
    },
    [selectState],
  );

  const openCurated = (destinationId: string) => {
    const destination = getDestinationById(destinationId);
    if (!destination) return;
    setDraft({
      destinationId: destination.id,
      destination: undefined,
      destinationCoords: destination.coords,
    });
    toast(`${destination.name} selected`, {
      message: 'Add your dates, then check the live places and budget.',
    });
    navigate('/#planner');
  };

  const planFromState = async (state: IndiaState) => {
    const result: GeocodeResult = {
      id: `hub-${state.id}`,
      name: state.hub.name,
      label: `${state.hub.name}, ${state.name}, India`,
      lat: state.hub.lat,
      lng: state.hub.lng,
      type: 'city',
      state: state.name,
      country: 'India',
      countryCode: 'IN',
    };
    setPlanning(state.id);
    try {
      const live = await getLiveDestination({
        lat: result.lat,
        lng: result.lng,
        name: result.name,
      });
      setDraft({
        destinationId: live.id,
        destination: live,
        destinationCoords: live.coords,
      });
      toast('Live destination ready', {
        message: `${live.name}: places, photos and weather will load from live sources.`,
      });
    } catch {
      const fallback = buildEstimatedDestination(result);
      registerDestination(fallback);
      setDraft({
        destinationId: fallback.id,
        destination: fallback,
        destinationCoords: fallback.coords,
      });
      toast('Offline estimate ready', {
        tone: 'info',
        message: `Start the live API to load real places and photos for ${state.hub.name}.`,
      });
    } finally {
      setPlanning(null);
      navigate('/#planner');
    }
  };

  return (
    <div>
      <section className="relative overflow-hidden border-b border-ink-900/[0.06] dark:border-white/10">
        <div className="absolute inset-0 bg-gradient-to-b from-brand-50 via-sand-50 to-sand-50 dark:from-ink-800 dark:via-ink-900 dark:to-ink-900" />
        <div className="absolute -right-16 -top-10 h-64 w-64 rounded-full bg-sunset-300/25 blur-3xl dark:bg-sunset-500/10" />
        <div className="relative mx-auto max-w-7xl px-4 pb-9 pt-10 sm:px-6 sm:pt-12 lg:px-8">
          <Badge tone="brand" size="md" icon={<MapPinned className="h-3.5 w-3.5" />}>
            India atlas · {indiaStates.length} states & union territories
          </Badge>
          <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold leading-tight tracking-tight text-ink-900 dark:text-white sm:text-4xl lg:text-5xl">
            Find your next trip,
            <span className="block bg-gradient-to-r from-brand-700 via-brand-500 to-sunset-500 bg-clip-text text-transparent dark:from-brand-300 dark:via-brand-400 dark:to-sunset-400">
              state by state.
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-700/70 dark:text-sand-100/70">
            Tap a state on the map to see the places locals would take you. Every state has a
            ready-to-plan gateway city, and each pin can become a live trip with real places,
            photos and weather.
          </p>
          <dl className="mt-7 grid max-w-xl grid-cols-3 gap-3 border-t border-ink-900/10 pt-5 dark:border-white/10">
            {[
              { label: 'States & UTs', value: indiaStates.length },
              { label: 'Handpicked places', value: indiaPlaceCount },
              { label: 'Curated guides', value: indiaStates.filter((state) => state.destinations.length > 0).length },
            ].map((stat) => (
              <div key={stat.label}>
                <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-700/70 dark:text-sand-100/70">
                  {stat.label}
                </dt>
                <dd className="mt-1 font-display text-2xl font-extrabold text-ink-900 dark:text-white">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7 xl:col-span-8">
            {geo ? (
              <IndiaStateMap
                data={geo}
                selectedIso={selected?.iso ?? null}
                onSelect={selectByIso}
                focus={focus}
                className="h-[380px] sm:h-[460px] lg:h-[560px]"
              />
            ) : (
              <div
                className="flex h-[380px] animate-pulse items-center justify-center rounded-3xl border border-ink-900/10 bg-brand-50 text-sm font-semibold text-ink-700/60 dark:border-white/10 dark:bg-ink-800 dark:text-sand-100/60 sm:h-[460px] lg:h-[560px]"
                role="status"
              >
                Loading the India map…
              </div>
            )}
            <p className="mt-2 text-[11px] leading-relaxed text-ink-700/60 dark:text-sand-100/60">
              Tiles © OpenStreetMap contributors. State boundaries from Natural Earth (public
              domain) and indicative only.
            </p>
          </div>

          <div className="lg:col-span-5 xl:col-span-4">
            <StatePanel
              state={selected}
              planning={planning}
              onPlan={planFromState}
              onOpenCurated={openCurated}
              onQuickSelect={(id) => {
                const state = indiaStates.find((item) => item.id === id);
                if (state) selectState(state);
              }}
            />
          </div>
        </div>

        <section className="mt-10" aria-labelledby="browse-states">
          <div className="flex flex-col gap-4 border-b border-ink-900/[0.06] pb-4 dark:border-white/10 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-700 dark:text-brand-300">
                Browse the atlas
              </p>
              <h2
                id="browse-states"
                className="mt-1 font-display text-2xl font-extrabold text-ink-900 dark:text-white"
              >
                Every state and union territory
              </h2>
            </div>
            <div className="w-full sm:max-w-xs">
              <label htmlFor="state-search" className="sr-only">
                Search states by name or place
              </label>
              <Input
                id="state-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search a state or place…"
                leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by region">
            {(['All', ...INDIA_REGIONS] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setRegion(item)}
                aria-pressed={region === item}
                className={cn(
                  'rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                  region === item
                    ? 'bg-brand-600 text-white ring-brand-600'
                    : 'bg-white text-ink-700 ring-ink-900/10 hover:border-brand-300 hover:text-brand-700 dark:bg-white/5 dark:text-sand-100 dark:ring-white/15 dark:hover:text-brand-200',
                )}
              >
                {item === 'All' ? 'All India' : item}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <p className="mt-8 rounded-2xl border border-dashed border-ink-900/15 p-8 text-center text-sm text-ink-700/70 dark:border-white/15 dark:text-sand-100/70">
              No state matches “{query}”. Try a place name such as “Hampi” or “Tea”.
            </p>
          ) : (
            <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((state) => {
                const active = state.id === selectedId;
                return (
                  <li key={state.id}>
                    <button
                      type="button"
                      onClick={() => selectState(state)}
                      aria-pressed={active}
                      className={cn(
                        'group flex h-full w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                        active
                          ? 'border-brand-500 bg-brand-50 shadow-sm dark:border-brand-400 dark:bg-brand-500/10'
                          : 'border-ink-900/[0.07] bg-white hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card dark:border-white/10 dark:bg-ink-800/60 dark:hover:border-brand-400',
                      )}
                    >
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="truncate font-display text-sm font-bold text-ink-900 dark:text-white">
                            {state.name}
                          </span>
                          <span
                            className={cn(
                              'shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide',
                              REGION_TONE[state.region],
                            )}
                          >
                            {state.region}
                          </span>
                        </span>
                        <span className="mt-1 block truncate text-xs text-ink-700/70 dark:text-sand-100/70">
                          {state.places.length} places · via {state.hub.name}
                        </span>
                      </span>
                      <ChevronRight
                        className="mt-0.5 h-4 w-4 shrink-0 text-ink-700/40 transition group-hover:translate-x-0.5 group-hover:text-brand-600 dark:text-sand-100/40"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function StatePanel({
  state,
  planning,
  onPlan,
  onOpenCurated,
  onQuickSelect,
}: {
  state: IndiaState | undefined;
  planning: string | null;
  onPlan: (state: IndiaState) => void;
  onOpenCurated: (destinationId: string) => void;
  onQuickSelect: (id: string) => void;
}) {
  if (!state) {
    return (
      <Card className="p-5 sm:p-6 lg:sticky lg:top-20">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-xl font-extrabold text-ink-900 dark:text-white">
          Pick a state to open its guide
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-700/70 dark:text-sand-100/70">
          Tap any boundary on the map, or start with one of these. You will get the best places,
          the right season and a gateway city you can turn into a live trip.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_STATES.map((id) => {
            const quick = indiaStates.find((item) => item.id === id);
            if (!quick) return null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onQuickSelect(id)}
                className="rounded-full bg-sand-100 px-3 py-1.5 text-xs font-bold text-ink-800 transition hover:bg-brand-50 hover:text-brand-700 dark:bg-white/10 dark:text-sand-100 dark:hover:bg-brand-500/15 dark:hover:text-brand-200"
              >
                {quick.name}
              </button>
            );
          })}
        </div>
        <div className="mt-5 rounded-2xl border border-dashed border-ink-900/15 p-4 text-xs leading-relaxed text-ink-700/70 dark:border-white/15 dark:text-sand-100/70">
          <p className="flex items-center gap-2 font-bold text-ink-900 dark:text-white">
            <Sparkles className="h-3.5 w-3.5 text-sunset-500" aria-hidden="true" />
            Live data, not a static list
          </p>
          <p className="mt-1.5">
            Each state guide links to its tourist gateway. Planning from there pulls real
            attractions, photo spots and the forecast from OpenStreetMap, Wikivoyage, Wikimedia
            and Open-Meteo.
          </p>
        </div>
      </Card>
    );
  }

  const curated = state.destinations
    .map((id) => getDestinationById(id))
    .filter((destination): destination is NonNullable<typeof destination> => Boolean(destination));
  const busy = planning === state.id;

  return (
    <Card className="overflow-hidden lg:sticky lg:top-20" aria-live="polite">
      <div className="border-b border-ink-900/[0.06] bg-gradient-to-br from-brand-700 to-brand-900 p-5 text-white dark:border-white/10 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em]">
            {state.type}
          </span>
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em]">
            {state.region}
          </span>
        </div>
        <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight">{state.name}</h2>
        <p className="mt-2 text-sm leading-relaxed text-white/85">{state.summary}</p>
      </div>

      <div className="p-5 sm:p-6">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
          <div>
            <dt className="font-bold uppercase tracking-wide text-ink-700/60 dark:text-sand-100/60">
              Capital
            </dt>
            <dd className="mt-0.5 font-semibold text-ink-900 dark:text-white">{state.capital}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase tracking-wide text-ink-700/60 dark:text-sand-100/60">
              Best time
            </dt>
            <dd className="mt-0.5 font-semibold text-ink-900 dark:text-white">{state.bestTime}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase tracking-wide text-ink-700/60 dark:text-sand-100/60">
              Gateway
            </dt>
            <dd className="mt-0.5 font-semibold text-ink-900 dark:text-white">
              {state.hub.name}
            </dd>
          </div>
          <div>
            <dt className="font-bold uppercase tracking-wide text-ink-700/60 dark:text-sand-100/60">
              Places
            </dt>
            <dd className="mt-0.5 font-semibold text-ink-900 dark:text-white">
              {state.places.length} handpicked
            </dd>
          </div>
        </dl>

        <h3 className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700 dark:text-brand-300">
          Where you will want to linger
        </h3>
        <ul className="mt-3 space-y-3">
          {state.places.map((place) => {
            const Icon = CATEGORY_ICON[place.category] ?? MapPin;
            return (
              <li key={`${state.id}-${place.name}`} className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sand-100 text-brand-700 dark:bg-white/10 dark:text-brand-200">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink-900 dark:text-white">
                    {place.name}
                    <span className="ml-1.5 text-[11px] font-medium text-ink-700/60 dark:text-sand-100/60">
                      {place.city}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-ink-700/70 dark:text-sand-100/70">
                    {place.note}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 space-y-2">
          <Button
            className="w-full"
            onClick={() => onPlan(state)}
            disabled={busy}
            leftIcon={
              busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <MapPinned className="h-4 w-4" aria-hidden="true" />
              )
            }
            rightIcon={busy ? undefined : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            {busy ? 'Building live guide…' : `Plan a ${state.hub.name} trip`}
          </Button>
          {curated.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {curated.map((destination) => (
                <button
                  key={destination.id}
                  type="button"
                  onClick={() => onOpenCurated(destination.id)}
                  className="rounded-full bg-sand-100 px-3 py-1.5 text-xs font-bold text-ink-800 transition hover:bg-brand-50 hover:text-brand-700 dark:bg-white/10 dark:text-sand-100 dark:hover:bg-brand-500/15 dark:hover:text-brand-200"
                >
                  {destination.name} guide
                </button>
              ))}
            </div>
          ) : null}
          <p className="pt-1 text-[11px] leading-relaxed text-ink-700/60 dark:text-sand-100/60">
            Planning from {state.hub.name} opens the planner with the map pin already set. Live
            places and photos load in the next step.
          </p>
        </div>
      </div>
    </Card>
  );
}
