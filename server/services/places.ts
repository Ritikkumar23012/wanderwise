import { ATTRIBUTION } from '../config';
import { clamp, distanceKm, firstSentences, hashString, normalizeName, roundTo } from '../lib/text';
import { nearbyCommonsPhotos, type CommonsPhoto } from '../providers/commons';
import { getNearbyFeatures, type OsmFeature } from '../providers/overpass';
import { matchWikiPage, nearbyWikiPages, type WikiPage } from '../providers/wikipedia';
import { getVoyageGuide, type VoyageListing } from '../providers/wikivoyage';
import type { DataMeta, PlacesPayload } from '../types';
import type { Destination, Place, PlaceCategory } from '../../src/types/index';

const CATEGORY_WEIGHT: Record<PlaceCategory, number> = {
  History: 3.6,
  Nature: 3.1,
  Viewpoint: 3.4,
  Beach: 3.3,
  Spiritual: 2.4,
  Shopping: 2,
  Adventure: 2.6,
  Photography: 2.2,
  Food: 1.5,
};

const BEST_TIME: Record<PlaceCategory, string> = {
  History: 'Morning or late afternoon',
  Nature: 'Early morning',
  Food: 'Lunch or dinner',
  Adventure: 'Morning',
  Spiritual: 'Early morning or evening aarti',
  Shopping: '10 am – 8 pm',
  Photography: 'Golden hour',
  Beach: 'Sunrise or sunset',
  Viewpoint: 'Sunset',
};

const BAD_NAME =
  /^(parking|toilets?|entrance|gate|office|bus stop|taxi stand|atm|hotel|guest house|police|hospital|school|college|fuel|petrol|bank)\b/i;

const BAD_WIKI =
  /(constituency|district|division|railway station|school|college|hospital|university|institute|tehsil|village|stadium|airport|police|prison|cemetery|assembly|municipal|corporation|cantonment|power station|water treatment)/i;

const BAD_LISTING =
  /(auditorium|conference|assembly|legislative|government|office|railway station|bus stand|hospital|school|college|university|stadium|airport|police|prison|cemetery|power station)/i;

function categoryFromText(text: string, fallback: PlaceCategory = 'History'): PlaceCategory {
  const haystack = text.toLowerCase();
  if (/temple|mosque|church|gurudwara|monastery|shrine|synagogue/.test(haystack)) return 'Spiritual';
  if (/beach|cove|shore|coast/.test(haystack)) return 'Beach';
  if (/view ?point|sunset point|lookout|panorama|observation/.test(haystack)) return 'Viewpoint';
  if (/gallery|street art|mural|art museum/.test(haystack)) return 'Photography';
  if (/market|bazaar|mall|shopping|handicraft|souvenir/.test(haystack)) return 'Shopping';
  if (/fort|palace|mahal|museum|monument|ruins|heritage|tomb|haveli|stepwell|baori/.test(haystack)) return 'History';
  if (/trek|hike|rafting|paraglid|safari|adventure|zip|diving|surf|boat|ride/.test(haystack)) return 'Adventure';
  if (/park|garden|lake|waterfall|forest|valley|hill|nature|wildlife|sanctuary|river/.test(haystack)) return 'Nature';
  if (/restaurant|cafe|food|cuisine|thali|biryani|sweets|bakery|bar\b|pub\b/.test(haystack)) return 'Food';
  return fallback;
}

function categoryForListing(listing: VoyageListing): PlaceCategory {
  const text = `${listing.name} ${listing.alt ?? ''} ${listing.content}`;
  switch (listing.type) {
    case 'eat':
    case 'drink':
      return 'Food';
    case 'buy':
      return 'Shopping';
    case 'do':
      return categoryFromText(text, 'Adventure');
    case 'see':
      return categoryFromText(text, 'History');
    default:
      return categoryFromText(text, 'Nature');
  }
}

function categoryForFeature(feature: OsmFeature): PlaceCategory {
  const { tags, name } = feature;
  const lower = name.toLowerCase();
  if (tags.natural === 'beach' || /beach|cove/i.test(lower)) return 'Beach';
  if (
    tags.tourism === 'viewpoint' ||
    ['peak', 'waterfall', 'cave_entrance', 'spring'].includes(tags.natural ?? '') ||
    /view ?point|sunset point|panorama|lookout/i.test(lower)
  ) {
    return 'Viewpoint';
  }
  if (tags.historic || tags.tourism === 'museum' || /fort|palace|mahal|ruins|monument|heritage|museum/i.test(lower)) {
    return 'History';
  }
  if (tags.amenity === 'place_of_worship' || /temple|church|mosque|gurudwara|monastery|shrine/i.test(lower)) {
    return 'Spiritual';
  }
  if (tags.shop === 'mall' || tags.shop === 'marketplace' || tags.amenity === 'marketplace' || /market|bazaar|mall/i.test(lower)) {
    return 'Shopping';
  }
  if (tags.tourism === 'artwork' || tags.tourism === 'gallery' || /gallery|street art|mural/i.test(lower)) {
    return 'Photography';
  }
  if (['zoo', 'theme_park', 'aquarium'].includes(tags.tourism ?? '') || tags.leisure === 'water_park' || /adventure|safari|zip|park/i.test(lower)) {
    return 'Adventure';
  }
  if (tags.amenity === 'restaurant' || tags.amenity === 'cafe') return 'Food';
  if (tags.leisure === 'park' || tags.leisure === 'garden' || tags.leisure === 'nature_reserve' || tags.natural) {
    return 'Nature';
  }
  return 'Nature';
}

function feeFromPrice(price: string | undefined, category: PlaceCategory): number {
  if (!price) return 0;
  if (/^free\b/i.test(price) || /\bfree\b/i.test(price.slice(0, 24)) && !/\d/.test(price.slice(0, 24))) {
    return 0;
  }
  if (/^(yes|paid|ticket|tickets)$/i.test(price.trim())) {
    return category === 'History' ? 100 : category === 'Adventure' ? 250 : 0;
  }
  const match = /(\d+(?:[.,]\d+)?)/.exec(price);
  if (!match) return 0;
  const number = Number(match[1].replace(',', '.'));
  if (!Number.isFinite(number)) return 0;
  const foreign = /[$€£¥]|\b(usd|eur|gbp|jpy|thb|idr)\b/i.test(price);
  return roundTo(clamp(foreign ? number * 85 : number, 0, 8000), 10);
}

function feeForFeature(feature: OsmFeature, category: PlaceCategory): number {
  return feeFromPrice(feature.tags.charge ?? feature.tags.fee, category);
}

function familyFriendly(text: string, type?: string): boolean {
  if (type === 'drink') return false;
  return !/\b(bar|pub|nightclub|casino|brewery|adult)\b/i.test(text);
}

function commonsUrl(file: string): string {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(
    file.replace(/ /g, '_'),
  )}?width=1200`;
}

function nearestCommons(
  commons: CommonsPhoto[],
  point: { lat: number; lng: number },
  maxKm = 0.9,
): CommonsPhoto | undefined {
  return commons
    .filter((photo) => photo.lat !== undefined && photo.lng !== undefined)
    .map((photo) => ({
      photo,
      distance: distanceKm(point, { lat: photo.lat as number, lng: photo.lng as number }),
    }))
    .filter((entry) => entry.distance < maxKm)
    .sort((a, b) => a.distance - b.distance)[0]?.photo;
}

function wikiImage(page: WikiPage | undefined): string | undefined {
  if (!page?.thumbnail) return undefined;
  if (/\.svg/i.test(page.thumbnail)) return undefined;
  return page.thumbnail;
}

function listingToPlace(
  listing: VoyageListing,
  destination: Destination,
  commons: CommonsPhoto[],
  pages: WikiPage[],
  meta: DataMeta,
): Place | null {
  if (listing.lat === undefined || listing.lng === undefined) return null;
  const point = { lat: listing.lat, lng: listing.lng };
  const distance = distanceKm(destination.coords, point);
  if (distance > 45) return null;
  const category = categoryForListing(listing);
  const page = matchWikiPage(pages, listing.wikipedia ?? listing.name, point);
  const photo = nearestCommons(commons, point, 3);
  const image = listing.image
    ? commonsUrl(listing.image)
    : wikiImage(page) ?? photo?.url ?? '';
  const seed = hashString(`${destination.id}:${listing.name}:${listing.lat}`);
  const contentLength = listing.content.length;
  const popularity = clamp(
    Math.round(45 + seed * 35 + Math.min(14, contentLength / 24) + (image ? 4 : 0)),
    20,
    98,
  );
  const description =
    firstSentences(listing.content, 240) ||
    (page ? firstSentences(page.extract, 220) : '') ||
    `${listing.name} is a ${category.toLowerCase()} stop in the Wikivoyage guide to ${destination.name}.`;

  return {
    id: listing.id,
    destinationId: destination.id,
    name: listing.name,
    category,
    distanceKm: Math.max(0.1, Math.round(distance * 10) / 10),
    travelTimeMinutes: Math.max(3, Math.round((distance / 24) * 60)),
    entryFee: feeFromPrice(listing.price, category),
    bestTime: listing.hours || BEST_TIME[category],
    rating: Number(clamp(4 + seed * 0.8 + (contentLength > 180 ? 0.1 : 0), 3.7, 4.9).toFixed(1)),
    popularity,
    familyFriendly: familyFriendly(`${listing.name} ${listing.content}`, listing.type),
    coords: point,
    image,
    description,
    imageCredit: listing.image
      ? 'Wikimedia Commons via Wikivoyage'
      : photo
        ? [photo.artist, photo.license].filter(Boolean).join(' · ')
        : page
          ? 'Wikipedia / Wikimedia Commons'
          : undefined,
    meta,
  };
}

function featureToPlace(
  feature: OsmFeature,
  destination: Destination,
  commons: CommonsPhoto[],
  pages: WikiPage[],
  meta: DataMeta,
): Place {
  const category = categoryForFeature(feature);
  const point = { lat: feature.lat, lng: feature.lng };
  const distance = distanceKm(destination.coords, point);
  const page = matchWikiPage(pages, feature.name, point);
  const photo = nearestCommons(commons, point);
  const seed = hashString(`${destination.id}:${feature.name}:${feature.lat}`);
  const popularity = clamp(Math.round(38 + seed * 48 + (page ? 12 : 0) + (photo ? 4 : 0)), 20, 98);
  const kind =
    feature.tags.tourism ||
    feature.tags.historic ||
    feature.tags.natural ||
    feature.tags.leisure ||
    feature.tags.amenity ||
    category.toLowerCase();
  const description = page?.extract
    ? firstSentences(page.extract, 230)
    : `${feature.name} is a ${String(kind).replace(/_/g, ' ')} near ${destination.name}.${
        feature.tags.opening_hours ? ` Opening hours: ${feature.tags.opening_hours}.` : ''
      }`;

  return {
    id: `live-place-${feature.id.replace('/', '-')}`,
    destinationId: destination.id,
    name: feature.name,
    category,
    distanceKm: Math.max(0.1, Math.round(distance * 10) / 10),
    travelTimeMinutes: Math.max(3, Math.round((distance / 24) * 60)),
    entryFee: feeForFeature(feature, category),
    bestTime: feature.tags.opening_hours || BEST_TIME[category],
    rating: Number(clamp(3.8 + seed * 0.8 + (page ? 0.2 : 0), 3.6, 4.9).toFixed(1)),
    popularity,
    familyFriendly: !/\b(bar|nightclub|casino)\b/i.test(`${feature.tags.amenity ?? ''}`),
    coords: point,
    image: wikiImage(page) ?? photo?.url ?? '',
    description,
    imageCredit: photo
      ? [photo.artist, photo.license].filter(Boolean).join(' · ')
      : page
        ? 'Wikipedia / Wikimedia Commons'
        : undefined,
    meta,
  };
}

function wikiPageToPlace(
  page: WikiPage,
  destination: Destination,
  commons: CommonsPhoto[],
  meta: DataMeta,
): Place | null {
  if (page.lat === undefined || page.lng === undefined) return null;
  if (BAD_WIKI.test(page.title) || !page.extract) return null;
  const point = { lat: page.lat, lng: page.lng };
  const distance = distanceKm(destination.coords, point);
  if (distance > 45) return null;
  const category = categoryFromText(`${page.title} ${page.extract}`, 'Nature');
  const photo = nearestCommons(commons, point);
  const seed = hashString(`${destination.id}:${page.title}:${page.lat}`);
  return {
    id: `wiki-place-${page.pageid}`,
    destinationId: destination.id,
    name: page.title,
    category,
    distanceKm: Math.max(0.1, Math.round(distance * 10) / 10),
    travelTimeMinutes: Math.max(3, Math.round((distance / 24) * 60)),
    entryFee: 0,
    bestTime: BEST_TIME[category],
    rating: Number(clamp(3.9 + seed * 0.7, 3.6, 4.8).toFixed(1)),
    popularity: clamp(Math.round(40 + seed * 40), 20, 95),
    familyFriendly: true,
    coords: point,
    image: wikiImage(page) ?? photo?.url ?? '',
    description: firstSentences(page.extract, 220),
    imageCredit: photo
      ? [photo.artist, photo.license].filter(Boolean).join(' · ')
      : 'Wikipedia / Wikimedia Commons',
    meta,
  };
}

export async function buildLivePlaces(input: {
  destination: Destination;
  signal?: AbortSignal;
}): Promise<PlacesPayload> {
  const { destination, signal } = input;
  const anchor = destination.coords;

  const guide = await getVoyageGuide(anchor.lat, anchor.lng, destination.name, signal).catch(
    () => null,
  );
  const [pages, commons] = await Promise.all([
    nearbyWikiPages(anchor.lat, anchor.lng, 10000, 30, signal).catch(() => [] as WikiPage[]),
    nearbyCommonsPhotos(anchor.lat, anchor.lng, 12000, 40, signal).catch(() => []),
  ]);

  const updatedAt = new Date().toISOString();
  const meta: DataMeta = {
    source: 'live',
    updatedAt,
    providers: ['Wikivoyage', 'Wikipedia', 'Wikimedia Commons'],
    attribution: ATTRIBUTION,
  };

  const places: Place[] = [];
  const seen = new Set<string>();
  const push = (place: Place | null) => {
    if (!place) return;
    const key = normalizeName(place.name);
    if (!key || seen.has(key)) return;
    seen.add(key);
    places.push(place);
  };

  if (guide) {
    guide.listings
      .filter(
        (listing) =>
          listing.type !== 'sleep' &&
          !BAD_LISTING.test(`${listing.name} ${listing.alt ?? ''} ${listing.content.slice(0, 220)}`),
      )
      .map((listing) => listingToPlace(listing, destination, commons, pages, meta))
      .forEach(push);
  }

  // Overpass adds anything the guide missed, but never blocks the response for long.
  if (places.length < 10) {
    const features = await getNearbyFeatures(anchor.lat, anchor.lng, 12, signal).catch(() => []);
    features
      .filter((feature) => {
        if (feature.name.length < 3 || BAD_NAME.test(feature.name)) return false;
        if (feature.tags.tourism === 'hotel' || feature.tags.tourism === 'guest_house') return false;
        return true;
      })
      .map((feature) => featureToPlace(feature, destination, commons, pages, meta))
      .forEach(push);
  }

  if (places.length < 6) {
    pages
      .map((page) => wikiPageToPlace(page, destination, commons, meta))
      .forEach(push);
  }

  places.sort((a, b) => {
    const aScore = CATEGORY_WEIGHT[a.category] + a.popularity / 100 + (a.image ? 0.3 : 0);
    const bScore = CATEGORY_WEIGHT[b.category] + b.popularity / 100 + (b.image ? 0.3 : 0);
    return bScore - aScore;
  });

  // One of each category first, then fill by score so the filter chips all work.
  const diversified: Place[] = [];
  const used = new Set<string>();
  for (const category of Object.keys(CATEGORY_WEIGHT) as PlaceCategory[]) {
    const first = places.find((place) => place.category === category);
    if (first) {
      diversified.push(first);
      used.add(first.id);
    }
  }
  for (const place of places) {
    if (diversified.length >= 18) break;
    if (used.has(place.id)) continue;
    diversified.push(place);
    used.add(place.id);
  }

  return { places: diversified.slice(0, 18), meta };
}
