import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { divIcon } from 'leaflet';
import {
  Check,
  Database,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  TriangleAlert,
} from 'lucide-react';
import type { GeocodeResult, LatLng } from '@/types';
import { liveGet } from '@/services/liveApi';
import {
  geolocationErrorMessage,
  getCurrentPosition,
  reverseLocation,
  searchLocations,
} from '@/services/geoService';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

export type PickerRole = 'destination' | 'origin';

interface MapPickerProps {
  open: boolean;
  role: PickerRole;
  onClose: () => void;
  onPick: (result: GeocodeResult) => void;
  initialCenter?: LatLng;
  picking?: boolean;
}

const INDIA_CENTER: LatLng = { lat: 22.9734, lng: 78.6569 };

const PIN_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';

const pinIcon = divIcon({
  className: 'ww-marker',
  html: `<div class="ww-marker__body" style="--marker-color:#0d857f"><span class="ww-marker__glyph">${PIN_SVG}</span></div>`,
  iconSize: [34, 42],
  iconAnchor: [17, 40],
  popupAnchor: [0, -38],
});

function ClickToPick({ onPick }: { onPick: (latlng: LatLng) => void }) {
  useMapEvents({
    click(event) {
      onPick({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  return null;
}

function Recenter({ point, zoom }: { point: LatLng | null; zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    if (!point) return;
    map.setView([point.lat, point.lng], zoom ?? Math.max(map.getZoom(), 11), {
      animate: true,
    });
  }, [map, point?.lat, point?.lng, zoom]);
  return null;
}

function coordinateName(lat: number, lng: number): string {
  return `${lat.toFixed(3)}, ${lng.toFixed(3)}`;
}

export function MapPicker({
  open,
  role,
  onClose,
  onPick,
  initialCenter,
  picking = false,
}: MapPickerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [preview, setPreview] = useState<GeocodeResult | null>(null);
  const [reverseLoading, setReverseLoading] = useState(false);
  const [reverseError, setReverseError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [center, setCenter] = useState<LatLng>(initialCenter ?? INDIA_CENTER);
  const [recenter, setRecenter] = useState<LatLng | null>(null);
  const [liveOk, setLiveOk] = useState<boolean | null>(null);
  const searchAbort = useRef<AbortController | null>(null);

  // Reset transient state whenever the dialog opens for a fresh pick.
  useEffect(() => {
    if (!open) return;
    setPreview(null);
    setReverseError(null);
    setSearchError(null);
    setResults([]);
    setQuery('');
    setCenter(initialCenter ?? INDIA_CENTER);
    setRecenter(initialCenter ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Debounced Nominatim search through the live API.
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      setSearchError(null);
      return;
    }
    setSearching(true);
    setSearchError(null);
    const timer = window.setTimeout(() => {
      searchAbort.current?.abort();
      const controller = new AbortController();
      searchAbort.current = controller;
      searchLocations(trimmed, controller.signal)
        .then((found) => {
          setResults(found);
          setSearching(false);
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return;
          setSearching(false);
          setSearchError(
            error instanceof Error ? error.message : 'Search is unavailable right now.',
          );
        });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [query, open]);

  useEffect(() => () => searchAbort.current?.abort(), []);

  // Tell the user up front whether picks will be live or estimated.
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    liveGet<{ ok: boolean }>('/health', {}, controller.signal)
      .then((health) => setLiveOk(Boolean(health.ok)))
      .catch(() => setLiveOk(false));
    return () => controller.abort();
  }, [open]);

  const choosePreview = (result: GeocodeResult) => {
    setPreview(result);
    setCenter({ lat: result.lat, lng: result.lng });
    setRecenter({ lat: result.lat, lng: result.lng });
    setReverseError(null);
  };

  const resolvePoint = async (point: LatLng) => {
    setCenter(point);
    setRecenter(point);
    setReverseLoading(true);
    setReverseError(null);
    try {
      const place = await reverseLocation(point);
      setPreview(place);
    } catch (error) {
      setPreview({
        id: `pin-${point.lat.toFixed(4)}-${point.lng.toFixed(4)}`,
        name: coordinateName(point.lat, point.lng),
        label: coordinateName(point.lat, point.lng),
        lat: point.lat,
        lng: point.lng,
        type: 'point',
      });
      setReverseError(
        error instanceof Error
          ? error.message
          : 'Could not name this point. You can still use its coordinates.',
      );
    } finally {
      setReverseLoading(false);
    }
  };

  const useMyLocation = async () => {
    setLocating(true);
    setReverseError(null);
    try {
      const position = await getCurrentPosition();
      await resolvePoint({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      });
    } catch (error) {
      const message =
        error &&
        typeof error === 'object' &&
        'code' in error &&
        'message' in error
          ? geolocationErrorMessage(error as GeolocationPositionError)
          : error instanceof Error
            ? error.message
            : 'Could not read your location.';
      setReverseError(message);
    } finally {
      setLocating(false);
    }
  };

  const subtitle = useMemo(
    () =>
      role === 'destination'
        ? 'Search, use your current location, or tap the map to drop a pin. WanderWise builds the guide from that exact point.'
        : 'Pin the place you are starting from so transport uses the real road distance instead of a guessed city.',
    [role],
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={role === 'destination' ? 'Pick your destination on the map' : 'Pick your starting point'}
      description={subtitle}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => preview && onPick(preview)}
            disabled={!preview || reverseLoading}
            loading={picking}
            leftIcon={!picking ? <Check className="h-4 w-4" aria-hidden="true" /> : undefined}
          >
            {picking
              ? 'Building live guide…'
              : role === 'destination'
                ? 'Use this destination'
                : 'Use this starting point'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <Input
              label="Search for a place"
              placeholder="e.g. Jaipur, Fort Kochi, Manali"
              value={query}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              onChange={(event) => setQuery(event.target.value)}
              autoComplete="off"
            />
          </div>
          <Button
            variant="secondary"
            className="sm:mb-0"
            onClick={useMyLocation}
            loading={locating}
            leftIcon={!locating ? <LocateFixed className="h-4 w-4" aria-hidden="true" /> : undefined}
          >
            Use my location
          </Button>
        </div>

        {searchError ? (
          <p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:bg-amber-400/10 dark:text-amber-100">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {searchError}
          </p>
        ) : null}

        {searching ? (
          <p className="flex items-center gap-2 text-xs font-medium text-ink-700/70 dark:text-sand-100/70">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Searching OpenStreetMap…
          </p>
        ) : null}

        {results.length > 0 ? (
          <ul
            aria-label="Search results"
            className="max-h-44 divide-y divide-ink-900/[0.06] overflow-y-auto rounded-2xl border border-ink-900/10 dark:divide-white/10 dark:border-white/15"
          >
            {results.map((result) => (
              <li key={result.id}>
                <button
                  type="button"
                  onClick={() => choosePreview(result)}
                  className={cn(
                    'flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition hover:bg-brand-50/70 dark:hover:bg-brand-500/10',
                    preview?.id === result.id && 'bg-brand-50 dark:bg-brand-500/15',
                  )}
                >
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-300"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-ink-900 dark:text-white">
                      {result.name}
                    </span>
                    <span className="block truncate text-xs text-ink-700/70 dark:text-sand-100/70">
                      {result.label}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="relative isolate z-0 overflow-hidden rounded-2xl border border-ink-900/10 dark:border-white/15">
          <MapContainer
            center={[center.lat, center.lng]}
            zoom={initialCenter ? 11 : 5}
            scrollWheelZoom={false}
            className="h-[300px] w-full sm:h-[340px]"
            attributionControl
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <ClickToPick onPick={(point) => void resolvePoint(point)} />
            <Recenter point={recenter} />
            {preview ? (
              <Marker position={[preview.lat, preview.lng]} icon={pinIcon} title={preview.name} />
            ) : null}
          </MapContainer>
          {reverseLoading ? (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[500] flex items-center gap-2 rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-ink-800 shadow-card dark:bg-ink-900/95 dark:text-sand-100">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Naming this point…
            </div>
          ) : null}
        </div>

        <p className="text-xs text-ink-700/70 dark:text-sand-100/70">
          Tap anywhere on the map to drop a pin, then adjust it with another tap.
        </p>

        {reverseError ? (
          <p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:bg-amber-400/10 dark:text-amber-100">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {reverseError}
          </p>
        ) : null}

        {preview ? (
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-brand-600/20 bg-brand-50/70 p-3 dark:border-brand-400/20 dark:bg-brand-500/10">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-800 dark:text-brand-200">
                <MapPin className="h-3 w-3" aria-hidden="true" />
                Selected point
              </p>
              <p className="mt-1 truncate text-sm font-bold text-ink-900 dark:text-white">
                {preview.name}
              </p>
              <p className="mt-0.5 line-clamp-2 text-xs text-ink-700/75 dark:text-sand-100/75">
                {preview.label}
              </p>
            </div>
            <Badge tone="brand" className="shrink-0">
              {preview.lat.toFixed(3)}, {preview.lng.toFixed(3)}
            </Badge>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-ink-900/15 p-4 text-center dark:border-white/20">
            <p className="text-sm font-semibold text-ink-900 dark:text-white">
              No point selected yet
            </p>
            <p className="mt-1 text-xs text-ink-700/70 dark:text-sand-100/70">
              Use the search box, your location, or tap the map.
            </p>
          </div>
        )}

        <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-700/70 dark:text-sand-100/70">
          <Database className="h-3.5 w-3.5" aria-hidden="true" />
          Live data from OpenStreetMap Nominatim, Wikipedia, Wikimedia Commons and Open-Meteo.
        </p>
        {liveOk === false ? (
          <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
            The live API is offline, so this pick will use estimated rates until it reconnects.
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
