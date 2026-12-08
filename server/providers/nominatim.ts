import { config } from '../config';
import { cached } from '../lib/cache';
import { fetchJson, ProviderError } from '../lib/http';
import type { GeoSearchResult } from '../types';

interface NominatimResult {
  place_id?: number;
  osm_type?: string;
  osm_id?: number;
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  category?: string;
  type?: string;
  importance?: number;
  address?: Record<string, string>;
  namedetails?: Record<string, string>;
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: Record<string, string | undefined>;
}

interface PhotonResponse {
  features: PhotonFeature[];
}

let queue: Promise<unknown> = Promise.resolve();
let lastCall = 0;

/** Nominatim's usage policy asks for one request per second. */
function throttled<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = Math.max(0, 1100 - (Date.now() - lastCall));
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastCall = Date.now();
    return task();
  });
  queue = run.catch(() => undefined);
  return run;
}

function shortName(result: NominatimResult): string {
  return (
    result.namedetails?.name ||
    result.name ||
    result.address?.city ||
    result.address?.town ||
    result.address?.village ||
    result.address?.suburb ||
    result.address?.county ||
    result.display_name.split(',')[0]
  );
}

function mapNominatim(result: NominatimResult): GeoSearchResult {
  return {
    id: `osm-${result.osm_type ?? 'place'}-${result.osm_id ?? result.place_id ?? Math.random()}`,
    name: shortName(result),
    label: result.display_name,
    lat: Number(result.lat),
    lng: Number(result.lon),
    type: result.type ?? 'place',
    category: result.category,
    state: result.address?.state ?? result.address?.region,
    country: result.address?.country,
    countryCode: result.address?.country_code?.toUpperCase(),
    importance: result.importance,
  };
}

function mapPhoton(feature: PhotonFeature): GeoSearchResult {
  const properties = feature.properties;
  const [lng, lat] = feature.geometry.coordinates;
  const name =
    properties.name ||
    properties.city ||
    properties.county ||
    properties.street ||
    `${lat.toFixed(3)}, ${lng.toFixed(3)}`;
  const parts = [
    name,
    properties.city && properties.city !== name ? properties.city : null,
    properties.state,
    properties.country,
  ].filter(Boolean);
  return {
    id: `photon-${properties.osm_type ?? 'place'}-${properties.osm_id ?? `${lat}-${lng}`}`,
    name,
    label: parts.join(', '),
    lat,
    lng,
    type: properties.osm_value ?? properties.type ?? 'place',
    category: properties.osm_key,
    state: properties.state,
    country: properties.country,
    countryCode: properties.countrycode?.toUpperCase(),
  };
}

async function photonSearch(query: string, limit: number, signal?: AbortSignal) {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=${limit}&lang=en`;
  const data = await fetchJson<PhotonResponse>(url, {
    provider: 'Photon',
    signal,
    timeoutMs: 12000,
    retries: 1,
  });
  return (data.features ?? []).map(mapPhoton);
}

async function reversePhoton(lat: number, lng: number, signal?: AbortSignal) {
  const url = `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&lang=en`;
  const data = await fetchJson<PhotonResponse>(url, {
    provider: 'Photon',
    signal,
    timeoutMs: 12000,
    retries: 1,
  });
  const feature = data.features?.[0];
  if (!feature) throw new ProviderError('No place found near these coordinates', 'Photon', 404);
  return mapPhoton(feature);
}

export async function searchPlaces(
  query: string,
  limit = 6,
  signal?: AbortSignal,
): Promise<GeoSearchResult[]> {
  const normalized = query.trim().slice(0, 160);
  if (!normalized) return [];
  const key = `geocode:search:${normalized.toLowerCase()}:${limit}`;
  return cached(key, config.ttl.search, async () => {
    try {
      const url = new URL('https://nominatim.openstreetmap.org/search');
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('q', normalized);
      url.searchParams.set('limit', String(Math.min(10, Math.max(1, limit))));
      url.searchParams.set('addressdetails', '1');
      url.searchParams.set('namedetails', '1');
      url.searchParams.set('accept-language', 'en');
      if (config.nominatimEmail) url.searchParams.set('email', config.nominatimEmail);
      const results = await throttled(() =>
        fetchJson<NominatimResult[]>(url.toString(), {
          provider: 'Nominatim',
          signal,
          timeoutMs: 15000,
        }),
      );
      if (results.length > 0) return results.map(mapNominatim);
      return photonSearch(normalized, limit, signal);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      return photonSearch(normalized, limit, signal);
    }
  });
}

export async function reversePlace(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<GeoSearchResult> {
  const key = `geocode:reverse:${lat.toFixed(3)}:${lng.toFixed(3)}`;
  return cached(key, config.ttl.reverse, async () => {
    try {
      const url = new URL('https://nominatim.openstreetmap.org/reverse');
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('lat', String(lat));
      url.searchParams.set('lon', String(lng));
      url.searchParams.set('zoom', '10');
      url.searchParams.set('addressdetails', '1');
      url.searchParams.set('namedetails', '1');
      url.searchParams.set('accept-language', 'en');
      if (config.nominatimEmail) url.searchParams.set('email', config.nominatimEmail);
      const result = await throttled(() =>
        fetchJson<NominatimResult & { error?: string }>(url.toString(), {
          provider: 'Nominatim',
          signal,
          timeoutMs: 15000,
        }),
      );
      if (result.error) throw new ProviderError(result.error, 'Nominatim', 404);
      return mapNominatim(result);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      return reversePhoton(lat, lng, signal);
    }
  });
}
