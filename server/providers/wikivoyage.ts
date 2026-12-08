import { config } from '../config';
import { cached } from '../lib/cache';
import { fetchJson } from '../lib/http';
import { distanceKm, normalizeName } from '../lib/text';

export type VoyageListingType = 'see' | 'do' | 'eat' | 'buy' | 'drink' | 'sleep' | 'listing';

export interface VoyageListing {
  id: string;
  type: VoyageListingType;
  name: string;
  alt?: string;
  lat?: number;
  lng?: number;
  address?: string;
  directions?: string;
  hours?: string;
  price?: string;
  content: string;
  image?: string;
  wikipedia?: string;
  wikidata?: string;
  url?: string;
}

export interface VoyageGuide {
  title: string;
  extract: string;
  url: string;
  lat?: number;
  lng?: number;
  listings: VoyageListing[];
}

interface VoyageGeoPage {
  pageid: number;
  title: string;
  extract?: string;
  coordinates?: { lat: number; lon: number }[];
}

interface VoyageGeoResponse {
  query?: { pages?: Record<string, VoyageGeoPage> };
}

interface ParseResponse {
  parse?: { title?: string; wikitext?: string };
  error?: { info?: string };
}

const LISTING_TYPES = new Set(['see', 'do', 'eat', 'buy', 'drink', 'sleep', 'listing']);
const PARAM_KEYS =
  'name|alt|url|email|address|lat|long|directions|phone|tollfree|fax|hours|price|image|wikidata|wikipedia|lastedit|content|type';

/** Remove the most common wiki markup so text can be shown in a card. */
export function cleanWiki(value: string | undefined): string {
  if (!value) return '';
  return value
    .replace(/\{\{[\s\S]*?\}\}/g, ' ')
    .replace(/\[\[File:[^\]]*\]\]/gi, ' ')
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\[https?:\/\/[^\s\]]+\s+([^\]]+)\]/g, '$1')
    .replace(/\[https?:\/\/[^\]]+\]/g, ' ')
    .replace(/'''?/g, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function templateBodies(text: string): { type: VoyageListingType; body: string }[] {
  const results: { type: VoyageListingType; body: string }[] = [];
  for (let index = 0; index < text.length - 1; index += 1) {
    if (text[index] !== '{' || text[index + 1] !== '{') continue;
    const head = /^\s*([a-zA-Z]+)/.exec(text.slice(index + 2, index + 24))?.[1]?.toLowerCase();
    if (!head || !LISTING_TYPES.has(head)) continue;
    let depth = 0;
    let end = -1;
    for (let cursor = index; cursor < text.length - 1; cursor += 1) {
      if (text[cursor] === '{' && text[cursor + 1] === '{') {
        depth += 1;
        cursor += 1;
      } else if (text[cursor] === '}' && text[cursor + 1] === '}') {
        depth -= 1;
        cursor += 1;
        if (depth === 0) {
          end = cursor + 1;
          break;
        }
      }
    }
    if (end > index) {
      results.push({
        type: head as VoyageListingType,
        body: text.slice(index, end + 1),
      });
      index = end;
    }
  }
  return results;
}

function param(body: string, key: string): string | undefined {
  const expression = new RegExp(
    `\\|\\s*${key}\\s*=\\s*([\\s\\S]*?)(?=\\s*\\|\\s*(?:${PARAM_KEYS})\\s*=|\\}\\})`,
    'i',
  );
  const match = expression.exec(body);
  return match?.[1]?.trim();
}

function parseNumber(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const number = Number(value.replace(',', '.'));
  return Number.isFinite(number) ? number : undefined;
}

export function parseListings(wikitext: string): VoyageListing[] {
  const listings: VoyageListing[] = [];
  for (const template of templateBodies(wikitext)) {
    const explicitType = param(template.body, 'type')?.toLowerCase();
    const type = (
      explicitType && LISTING_TYPES.has(explicitType) ? explicitType : template.type
    ) as VoyageListingType;
    const name = cleanWiki(param(template.body, 'name'));
    if (!name || name.length < 2) continue;
    const lat = parseNumber(param(template.body, 'lat'));
    const lng = parseNumber(param(template.body, 'long') ?? param(template.body, 'lon'));
    const content = cleanWiki(param(template.body, 'content'));
    const listing: VoyageListing = {
      id: `voyage-${type}-${normalizeName(name).replace(/\s+/g, '-') || listings.length}`,
      type,
      name,
      alt: cleanWiki(param(template.body, 'alt')) || undefined,
      lat: lat !== undefined && lat >= -90 && lat <= 90 ? lat : undefined,
      lng: lng !== undefined && lng >= -180 && lng <= 180 ? lng : undefined,
      address: cleanWiki(param(template.body, 'address')) || undefined,
      directions: cleanWiki(param(template.body, 'directions')) || undefined,
      hours: cleanWiki(param(template.body, 'hours')) || undefined,
      price: cleanWiki(param(template.body, 'price')) || undefined,
      content,
      image: cleanWiki(param(template.body, 'image')) || undefined,
      wikipedia: cleanWiki(param(template.body, 'wikipedia')) || undefined,
      wikidata: cleanWiki(param(template.body, 'wikidata')) || undefined,
      url: param(template.body, 'url')?.trim() || undefined,
    };
    listings.push(listing);
  }
  return listings;
}

async function geosearch(lat: number, lng: number, signal?: AbortSignal) {
  const url = new URL('https://en.wikivoyage.org/w/api.php');
  url.searchParams.set('action', 'query');
  url.searchParams.set('format', 'json');
  url.searchParams.set('generator', 'geosearch');
  url.searchParams.set('ggscoord', `${lat}|${lng}`);
  url.searchParams.set('ggsradius', '10000');
  url.searchParams.set('ggslimit', '10');
  // Extracts here make geosearch take 15-20s. The guide text comes from the
  // parsed wikitext below, so only coordinates are needed.
  url.searchParams.set('prop', 'coordinates');
  url.searchParams.set('origin', '*');
  const data = await fetchJson<VoyageGeoResponse>(url.toString(), {
    provider: 'Wikivoyage',
    signal,
    timeoutMs: 8000,
    retries: 1,
  });
  return Object.values(data.query?.pages ?? {});
}

/** Find the nearest Wikivoyage destination guide and parse its listings. */
export async function getVoyageGuide(
  lat: number,
  lng: number,
  name?: string,
  signal?: AbortSignal,
): Promise<VoyageGuide | null> {
  const key = `voyage:${lat.toFixed(2)}:${lng.toFixed(2)}:${(name ?? '').toLowerCase()}`;
  return cached(key, config.ttl.wiki, async () => {
    let pages: VoyageGeoPage[] = [];
    const geoStart = Date.now();
    try {
      pages = await geosearch(lat, lng, signal);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
    }
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.log(`[wikivoyage] geosearch ${Date.now() - geoStart}ms, ${pages.length} pages`);
    }

    const target = normalizeName(name ?? '');
    const ranked = pages
      .map((page) => {
        const coords = page.coordinates?.[0];
        const distance = coords
          ? distanceKm({ lat, lng }, { lat: coords.lat, lng: coords.lon })
          : 99;
        const title = normalizeName(page.title);
        const nameScore = target && (title === target ? 0 : title.includes(target) || target.includes(title) ? 2 : 8) || 4;
        return { page, score: distance + nameScore };
      })
      .sort((a, b) => a.score - b.score);

    let chosen = ranked[0]?.page;
    if (!chosen && name) {
      // Direct lookup covers points outside the geosearch radius.
      chosen = { pageid: 0, title: name.trim() } as VoyageGeoPage;
    }
    if (!chosen) return null;

    try {
      const url = new URL('https://en.wikivoyage.org/w/api.php');
      url.searchParams.set('action', 'parse');
      url.searchParams.set('format', 'json');
      url.searchParams.set('formatversion', '2');
      url.searchParams.set('page', chosen.title);
      url.searchParams.set('prop', 'wikitext');
      url.searchParams.set('redirects', '1');
      const parseStart = Date.now();
      const parsed = await fetchJson<ParseResponse>(url.toString(), {
        provider: 'Wikivoyage',
        signal,
        timeoutMs: 15000,
        retries: 1,
      });
      if (process.env.NODE_ENV !== 'production') {
        // eslint-disable-next-line no-console
        console.log(
          `[wikivoyage] parse ${Date.now() - parseStart}ms, ${parsed.parse?.wikitext?.length ?? 0} chars`,
        );
      }
      if (!parsed.parse?.wikitext) return null;
      const listings = parseListings(parsed.parse.wikitext);
      return {
        title: parsed.parse.title ?? chosen.title,
        extract: chosen.extract ?? '',
        url: `https://en.wikivoyage.org/wiki/${encodeURIComponent(chosen.title.replace(/ /g, '_'))}`,
        lat: chosen.coordinates?.[0]?.lat,
        lng: chosen.coordinates?.[0]?.lon,
        listings,
      };
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      return null;
    }
  });
}
