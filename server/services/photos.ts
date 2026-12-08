import { ATTRIBUTION } from '../config';
import { firstSentences, hashString, titleCase } from '../lib/text';
import { nearbyCommonsPhotos, type CommonsPhoto } from '../providers/commons';
import { nearbyWikiPages, type WikiPage } from '../providers/wikipedia';
import { getVoyageGuide, type VoyageListing } from '../providers/wikivoyage';
import type { DataMeta, PhotosPayload } from '../types';
import type {
  CrowdLevel,
  Destination,
  PhotoGenre,
  PhotoSpot,
  TimeOfDay,
} from '../../src/types/index';

const JUNK =
  /(gem|emerald|birthday|song|album|doctor|institute|school|college|hospital|stadium|logo|map|chart|diagram|poster|advertisement|product|scan|document|cover art|book cover|screenshot|portrait of)/i;
const SCENIC =
  /(fort|palace|temple|beach|lake|mountain|valley|sunset|sunrise|street|market|garden|view|monument|architect|river|desert|hill|city|skyline|night|festival|elephant|camel|door|window|haveli|museum|bridge|waterfall|forest|coast|island|shrine|mosque|church)/i;
const BAD_WIKI =
  /(constituency|district|division|railway station|school|college|hospital|university|institute|tehsil|village|stadium|airport|assembly|municipal|corporation|cantonment)/i;

function genresFor(text: string): PhotoGenre[] {
  const haystack = text.toLowerCase();
  const genres = new Set<PhotoGenre>();
  if (/sunrise|dawn|morning/.test(haystack)) genres.add('Sunrise');
  if (/sunset|dusk|golden hour/.test(haystack)) genres.add('Sunset');
  if (/street|market|bazaar|crowd|people|food/.test(haystack)) genres.add('Street');
  if (/temple|church|palace|fort|architect|facade|building|mosque|haveli|monument/.test(haystack)) genres.add('Architecture');
  if (/night|stars|skyline|illuminat/.test(haystack)) genres.add('Night');
  if (/portrait of|portrait photography|\bmonk\b|\bwoman\b|\bman standing\b/.test(haystack)) {
    genres.add('Portrait');
  }
  if (genres.size === 0) genres.add('Landscape');
  return [...genres];
}

function timeOfDay(genres: PhotoGenre[], seed: number): TimeOfDay {
  if (genres.includes('Sunrise')) return 'Sunrise';
  if (genres.includes('Sunset')) return 'Golden hour';
  if (genres.includes('Night')) return 'Night';
  if (genres.includes('Street')) return seed > 0.5 ? 'Blue hour' : 'Daytime';
  return seed > 0.66 ? 'Golden hour' : seed > 0.3 ? 'Daytime' : 'Sunset';
}

function seasonFor(lat: number): string {
  const abs = Math.abs(lat);
  const south = lat < 0;
  if (abs < 20) return south ? 'May – September' : 'November – February';
  if (abs < 32) return south ? 'October – April' : 'October – March';
  if (abs < 48) return south ? 'November – March' : 'May – September';
  return south ? 'December – February' : 'June – August';
}

function crowdFor(seed: number): CrowdLevel {
  if (seed > 0.66) return 'High';
  if (seed > 0.3) return 'Moderate';
  return 'Low';
}

function ringPoint(
  anchor: { lat: number; lng: number },
  index: number,
): { lat: number; lng: number } {
  const seed = hashString(`ring:${anchor.lat.toFixed(3)}:${anchor.lng.toFixed(3)}:${index}`);
  const angle = seed * Math.PI * 2;
  const radius = 0.004 + (index % 5) * 0.0025;
  return {
    lat: anchor.lat + Math.sin(angle) * radius,
    lng: anchor.lng + Math.cos(angle) * radius,
  };
}

function commonsUrl(file: string): string {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(
    file.replace(/ /g, '_'),
  )}?width=1400`;
}

function listingPhoto(
  listing: VoyageListing,
  destination: Destination,
  meta: DataMeta,
): PhotoSpot | null {
  if (!listing.image || listing.lat === undefined || listing.lng === undefined) return null;
  const seed = hashString(`${listing.id}:${listing.name}`);
  const text = `${listing.name} ${listing.alt ?? ''} ${listing.content} ${listing.type}`;
  const genres = genresFor(text);
  return {
    id: `voyage-photo-${listing.id}`,
    destinationId: destination.id,
    name: listing.name,
    image: commonsUrl(listing.image),
    coords: { lat: listing.lat, lng: listing.lng },
    genres,
    whyGreat:
      firstSentences(listing.content, 180) ||
      `Featured in the Wikivoyage guide to ${destination.name}.`,
    bestTimeOfDay: timeOfDay(genres, seed),
    bestSeason: seasonFor(destination.coords.lat),
    crowdLevel: crowdFor(seed),
    entryFee: 0,
    tripodAllowed: true,
    droneAllowed: false,
    proTip: listing.hours
      ? `Opening hours: ${listing.hours}. Confirm local photography rules on arrival.`
      : 'Check opening hours and local photography rules before you set up.',
    instagramFavorite: seed > 0.5,
    hiddenGem: seed < 0.28,
    rating: Number((4.1 + seed * 0.8).toFixed(1)),
    imageCredit: 'Wikimedia Commons via Wikivoyage',
    sourceUrl: listing.url,
    meta,
  };
}

function commonsPhoto(
  photo: CommonsPhoto,
  destination: Destination,
  index: number,
  meta: DataMeta,
): PhotoSpot | null {
  const text = `${photo.name} ${photo.description ?? ''}`;
  if (!photo.name || JUNK.test(text)) return null;
  const seed = hashString(`${photo.id}:${photo.name}`);
  const genres = genresFor(text);
  const coords =
    photo.lat !== undefined && photo.lng !== undefined
      ? { lat: photo.lat, lng: photo.lng }
      : ringPoint(destination.coords, index);
  const description = photo.description?.replace(/^500px provided description:\s*/i, '').trim();
  const displayName =
    description && description.length > 6 && description.length < 80
      ? titleCase(description.replace(/[.,;:]+$/, ''))
      : titleCase(photo.name);
  const credit = [photo.artist, photo.license].filter(Boolean).join(' · ');

  return {
    id: photo.id,
    destinationId: destination.id,
    name: displayName,
    image: photo.url,
    coords,
    genres,
    whyGreat:
      firstSentences(description ?? '', 180) ||
      `A geotagged Wikimedia Commons photograph taken near ${destination.name}.`,
    bestTimeOfDay: timeOfDay(genres, seed),
    bestSeason: seasonFor(destination.coords.lat),
    crowdLevel: crowdFor(seed),
    entryFee: 0,
    tripodAllowed: seed > 0.2,
    droneAllowed: false,
    proTip:
      'Check local rules before setting up a tripod or drone; many heritage sites restrict both at peak hours.',
    instagramFavorite: seed > 0.55,
    hiddenGem: seed < 0.3,
    rating: Number((4 + seed * 0.9).toFixed(1)),
    imageCredit: credit || 'Wikimedia Commons',
    sourceUrl: photo.descriptionUrl,
    meta,
  };
}

function wikiPhoto(
  page: WikiPage,
  destination: Destination,
  index: number,
  meta: DataMeta,
): PhotoSpot | null {
  if (!page.thumbnail || /\.svg/i.test(page.thumbnail)) return null;
  if (BAD_WIKI.test(page.title) || !page.extract) return null;
  const seed = hashString(`${page.pageid}:${page.title}`);
  const genres = genresFor(`${page.title} ${page.description ?? ''} ${page.extract}`);
  return {
    id: `wiki-photo-${page.pageid}`,
    destinationId: destination.id,
    name: page.title,
    image: page.thumbnail,
    coords:
      page.lat !== undefined && page.lng !== undefined
        ? { lat: page.lat, lng: page.lng }
        : ringPoint(destination.coords, index + 10),
    genres,
    whyGreat: firstSentences(page.extract, 180),
    bestTimeOfDay: timeOfDay(genres, seed),
    bestSeason: seasonFor(destination.coords.lat),
    crowdLevel: crowdFor(seed),
    entryFee: 0,
    tripodAllowed: true,
    droneAllowed: false,
    proTip: 'This is a representative Wikipedia image. Check opening hours before you go.',
    instagramFavorite: seed > 0.5,
    hiddenGem: seed < 0.25,
    rating: Number((4 + seed * 0.8).toFixed(1)),
    imageCredit: 'Wikipedia / Wikimedia Commons',
    sourceUrl: page.url,
    meta,
  };
}

export async function buildLivePhotos(input: {
  destination: Destination;
  signal?: AbortSignal;
}): Promise<PhotosPayload> {
  const { destination, signal } = input;
  const anchor = destination.coords;
  const guide = await getVoyageGuide(anchor.lat, anchor.lng, destination.name, signal).catch(
    () => null,
  );
  const [commons, pages] = await Promise.all([
    nearbyCommonsPhotos(anchor.lat, anchor.lng, 14000, 50, signal).catch(() => []),
    nearbyWikiPages(anchor.lat, anchor.lng, 14000, 30, signal).catch(() => []),
  ]);

  const updatedAt = new Date().toISOString();
  const meta: DataMeta = {
    source: 'live',
    updatedAt,
    providers: ['Wikivoyage', 'Wikimedia Commons', 'Wikipedia'],
    attribution: ATTRIBUTION,
  };

  const photos: PhotoSpot[] = [];
  const seenNames = new Set<string>();
  const seenImages = new Set<string>();
  const push = (spot: PhotoSpot | null) => {
    if (!spot) return;
    const key = spot.name.toLowerCase();
    if (seenNames.has(key) || seenImages.has(spot.image)) return;
    seenNames.add(key);
    seenImages.add(spot.image);
    photos.push(spot);
  };

  if (guide) {
    guide.listings
      .filter((listing) => listing.type !== 'sleep')
      .map((listing) => listingPhoto(listing, destination, meta))
      .forEach(push);
  }

  const rankedCommons = commons
    .map((photo) => {
      const text = `${photo.name} ${photo.description ?? ''}`;
      const scenic = SCENIC.test(text) ? 2 : 0;
      const named = text.toLowerCase().includes(destination.name.toLowerCase()) ? 3 : 0;
      const located = photo.lat !== undefined && photo.lng !== undefined ? 1 : 0;
      return { photo, score: scenic + named + located + (photo.width > 2000 ? 0.5 : 0) };
    })
    .filter((entry) => !JUNK.test(`${entry.photo.name} ${entry.photo.description ?? ''}`))
    .sort((a, b) => b.score - a.score);

  rankedCommons
    .map((entry, index) => commonsPhoto(entry.photo, destination, index, meta))
    .forEach(push);

  if (photos.length < 8) {
    pages
      .map((page, index) => wikiPhoto(page, destination, index, meta))
      .forEach(push);
  }

  return { photos: photos.slice(0, 12), meta };
}
