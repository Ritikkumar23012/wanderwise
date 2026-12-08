import { config } from '../config';
import { cached } from '../lib/cache';
import { fetchJson } from '../lib/http';
import { distanceKm, normalizeName } from '../lib/text';

export interface WikiPage {
  pageid: number;
  title: string;
  extract: string;
  description?: string;
  thumbnail?: string;
  url?: string;
  lat?: number;
  lng?: number;
}

interface WikiGeneratorPage {
  pageid: number;
  title: string;
  index?: number;
  extract?: string;
  description?: string;
  fullurl?: string;
  thumbnail?: { source: string; width: number; height: number };
  coordinates?: { lat: number; lon: number }[];
}

interface WikiGeneratorResponse {
  query?: { pages?: Record<string, WikiGeneratorPage> };
}

interface WikiSummary {
  title: string;
  description?: string;
  extract?: string;
  thumbnail?: { source: string };
  originalimage?: { source: string };
  coordinates?: { lat: number; lon: number };
  content_urls?: { desktop?: { page?: string } };
}

function mapPage(page: WikiGeneratorPage): WikiPage {
  return {
    pageid: page.pageid,
    title: page.title,
    extract: page.extract ?? '',
    description: page.description,
    thumbnail: page.thumbnail?.source,
    url: page.fullurl,
    lat: page.coordinates?.[0]?.lat,
    lng: page.coordinates?.[0]?.lon,
  };
}

/** Batched Wikipedia geosearch: extracts, thumbnails and coordinates in one call. */
export async function nearbyWikiPages(
  lat: number,
  lng: number,
  radiusMeters = 14000,
  limit = 30,
  signal?: AbortSignal,
): Promise<WikiPage[]> {
  const key = `wiki:nearby:${lat.toFixed(3)}:${lng.toFixed(3)}:${radiusMeters}:${limit}`;
  return cached(key, config.ttl.wiki, async () => {
    const url = new URL('https://en.wikipedia.org/w/api.php');
    url.searchParams.set('action', 'query');
    url.searchParams.set('format', 'json');
    url.searchParams.set('generator', 'geosearch');
    url.searchParams.set('ggscoord', `${lat}|${lng}`);
    url.searchParams.set('ggsradius', String(Math.min(10000, Math.max(500, radiusMeters))));
    url.searchParams.set('ggslimit', String(Math.min(40, Math.max(5, limit))));
    url.searchParams.set('prop', 'extracts|pageimages|coordinates|info');
    url.searchParams.set('exintro', '1');
    url.searchParams.set('explaintext', '1');
    url.searchParams.set('exlimit', '20');
    url.searchParams.set('piprop', 'thumbnail');
    url.searchParams.set('pithumbsize', '900');
    url.searchParams.set('inprop', 'url');
    url.searchParams.set('origin', '*');
    const data = await fetchJson<WikiGeneratorResponse>(url.toString(), {
      provider: 'Wikipedia',
      signal,
      timeoutMs: 15000,
    });
    const pages = Object.values(data.query?.pages ?? {});
    return pages
      .map(mapPage)
      .sort((a, b) => (a.lat !== undefined && b.lat !== undefined
        ? distanceKm({ lat, lng }, { lat: a.lat, lng: a.lng ?? lng }) -
          distanceKm({ lat, lng }, { lat: b.lat, lng: b.lng ?? lng })
        : 0));
  });
}

export async function wikiSummary(title: string, signal?: AbortSignal): Promise<WikiSummary | null> {
  const normalized = title.trim();
  if (!normalized) return null;
  const key = `wiki:summary:${normalized.toLowerCase()}`;
  return cached(key, config.ttl.wiki, async () => {
    try {
      const data = await fetchJson<WikiSummary>(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(normalized.replace(/ /g, '_'))}`,
        { provider: 'Wikipedia', signal, timeoutMs: 12000, retries: 1 },
      );
      return data;
    } catch {
      return null;
    }
  });
}

export interface DestinationProfile {
  title: string;
  description: string;
  extract: string;
  image?: string;
  url?: string;
  lat?: number;
  lng?: number;
  nearby: WikiPage[];
}

/** Best-effort encyclopaedic profile for a coordinate, using the place name first. */
export async function getDestinationProfile(
  lat: number,
  lng: number,
  name?: string,
  signal?: AbortSignal,
): Promise<DestinationProfile> {
  const [nearby, summary] = await Promise.all([
    nearbyWikiPages(lat, lng, 12000, 24, signal).catch(() => [] as WikiPage[]),
    name ? wikiSummary(name, signal) : Promise.resolve(null),
  ]);

  const nearest = nearby.find((page) => {
    if (page.lat === undefined || page.lng === undefined) return false;
    return distanceKm({ lat, lng }, { lat: page.lat, lng: page.lng ?? lng }) < 8;
  });
  const title = summary?.title ?? nearest?.title ?? name ?? 'Your destination';
  const description =
    summary?.description ??
    nearest?.description ??
    (summary?.extract ? summary.extract.split('. ')[0] : undefined) ??
    '';
  const extract = summary?.extract ?? nearest?.extract ?? '';
  const image =
    summary?.originalimage?.source ??
    summary?.thumbnail?.source ??
    nearest?.thumbnail;
  const url = summary?.content_urls?.desktop?.page ?? nearest?.url;

  return {
    title,
    description,
    extract,
    image,
    url,
    lat: summary?.coordinates?.lat ?? nearest?.lat,
    lng: summary?.coordinates?.lon ?? nearest?.lng,
    nearby,
  };
}

/** Pick the page that best represents an OSM feature. */
export function matchWikiPage(
  pages: WikiPage[],
  name: string,
  coords?: { lat: number; lng: number },
): WikiPage | undefined {
  const target = normalizeName(name);
  if (!target) return undefined;
  const exact = pages.find((page) => normalizeName(page.title) === target);
  if (exact) return exact;
  const contains = pages.find((page) => {
    const title = normalizeName(page.title);
    return title.includes(target) || target.includes(title);
  });
  if (contains) return contains;
  if (!coords) return undefined;
  return pages
    .filter((page) => page.lat !== undefined && page.lng !== undefined)
    .map((page) => ({
      page,
      distance: distanceKm(coords, { lat: page.lat as number, lng: page.lng as number }),
    }))
    .filter((entry) => entry.distance < 0.45)
    .sort((a, b) => a.distance - b.distance)[0]?.page;
}
