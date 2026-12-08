import { config } from '../config';
import { cached } from '../lib/cache';
import { fetchJson } from '../lib/http';
import { distanceKm } from '../lib/text';

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements: OverpassElement[];
  remark?: string;
}

export interface OsmFeature {
  id: string;
  name: string;
  lat: number;
  lng: number;
  tags: Record<string, string>;
}

/**
 * Public Overpass instances are frequently saturated. Query two mirrors in
 * parallel and take the first usable answer instead of waiting for timeouts.
 */
const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

function parseElements(elements: OverpassElement[]): OsmFeature[] {
  const seen = new Set<string>();
  const features: OsmFeature[] = [];
  for (const element of elements) {
    const lat = element.lat ?? element.center?.lat;
    const lng = element.lon ?? element.center?.lon;
    const tags = element.tags ?? {};
    const name = tags['name:en'] || tags.name;
    if (lat === undefined || lng === undefined || !name) continue;
    const key = `${name.toLowerCase()}:${lat.toFixed(2)}:${lng.toFixed(2)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    features.push({
      id: `${element.type}/${element.id}`,
      name: name.trim(),
      lat,
      lng,
      tags,
    });
  }
  return features;
}

async function runQuery(query: string, signal?: AbortSignal): Promise<OsmFeature[]> {
  const attempts = MIRRORS.map(async (endpoint) => {
    const body = new URLSearchParams({ data: query }).toString();
    const data = await fetchJson<OverpassResponse>(endpoint, {
      provider: 'Overpass',
      method: 'POST',
      body,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeoutMs: 8000,
      retries: 0,
      signal,
    });
    if (!Array.isArray(data.elements)) throw new Error('Unexpected Overpass payload');
    return parseElements(data.elements);
  });

  try {
    return await Promise.any(attempts);
  } catch {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    return [];
  }
}

/** Named attractions, historic sites, nature, food and shopping near a point. */
export async function getNearbyFeatures(
  lat: number,
  lng: number,
  radiusKm = 14,
  signal?: AbortSignal,
): Promise<OsmFeature[]> {
  const radius = Math.round(radiusKm * 1000);
  const key = `overpass:features:${lat.toFixed(3)}:${lng.toFixed(3)}:${radius}`;
  return cached(key, config.ttl.places, async () => {
    const query = `
[out:json][timeout:12];
(
  nwr["tourism"~"^(attraction|museum|viewpoint|artwork|gallery|zoo|theme_park)$"]["name"](around:${radius},${lat},${lng});
  nwr["historic"]["name"](around:${radius},${lat},${lng});
  nwr["leisure"~"^(park|garden|nature_reserve)$"]["name"](around:${radius},${lat},${lng});
  nwr["natural"~"^(beach|peak|waterfall|cave_entrance)$"]["name"](around:${radius},${lat},${lng});
  nwr["amenity"="place_of_worship"]["name"](around:${radius},${lat},${lng});
  nwr["shop"~"^(mall|marketplace)$"]["name"](around:${radius},${lat},${lng});
  nwr["amenity"="marketplace"]["name"](around:${radius},${lat},${lng});
  nwr["amenity"~"^(restaurant|cafe)$"]["wikipedia"](around:${radius},${lat},${lng});
);
out center tags 120;
`;
    return runQuery(query, signal);
  });
}

export interface OsmTransportNodes {
  airports: OsmFeature[];
  railheads: OsmFeature[];
  busStations: OsmFeature[];
}

/** Nearest airport, railway station and bus station for last-mile guidance. */
export async function getTransportNodes(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<OsmTransportNodes> {
  const key = `overpass:transport:${lat.toFixed(2)}:${lng.toFixed(2)}`;
  return cached(key, config.ttl.destination, async () => {
    const query = `
[out:json][timeout:12];
(
  nwr["aeroway"="aerodrome"]["name"](around:120000,${lat},${lng});
  nwr["railway"="station"]["name"](around:70000,${lat},${lng});
  nwr["amenity"="bus_station"]["name"](around:40000,${lat},${lng});
);
out center tags 40;
`;
    const features = await runQuery(query, signal);
    const origin = { lat, lng };
    const byDistance = (items: OsmFeature[]) =>
      [...items].sort((a, b) => distanceKm(origin, a) - distanceKm(origin, b));
    return {
      airports: byDistance(features.filter((feature) => feature.tags.aeroway === 'aerodrome')),
      railheads: byDistance(features.filter((feature) => feature.tags.railway === 'station')),
      busStations: byDistance(features.filter((feature) => feature.tags.amenity === 'bus_station')),
    };
  });
}
