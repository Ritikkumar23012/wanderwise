import { ATTRIBUTION } from '../config';
import { clamp, cleanHtml, distanceKm, firstSentences, hashString, roundTo, slug } from '../lib/text';
import { nearbyCommonsPhotos } from '../providers/commons';
import { reversePlace } from '../providers/nominatim';
import { getDestinationProfile } from '../providers/wikipedia';
import { getVoyageGuide } from '../providers/wikivoyage';
import type { DataMeta, DestinationPayload } from '../types';
import type {
  Destination,
  Interest,
  LocalTransportOption,
  TravelStyle,
} from '../../src/types/index';

const COUNTRY_MULTIPLIER: Record<string, number> = {
  IN: 1,
  US: 3.2,
  GB: 2.8,
  AE: 2.2,
  FR: 2.7,
  IT: 2.5,
  ES: 2.3,
  DE: 2.4,
  JP: 2.1,
  TH: 1.25,
  ID: 1.05,
  NP: 0.85,
  LK: 0.95,
  SG: 2.6,
  AU: 2.9,
  CA: 2.7,
  CH: 3.6,
  NL: 2.6,
  PT: 2.1,
  VN: 0.9,
  MY: 1.1,
  TR: 1.3,
  EG: 0.9,
  ZA: 1.2,
  BR: 1.5,
  MX: 1.5,
  NZ: 2.6,
};

const CITY_PREMIUM: { match: RegExp; factor: number }[] = [
  { match: /mumbai|delhi|bengaluru|bangalore|singapore|new york|london|paris|tokyo|dubai/i, factor: 1.18 },
  { match: /goa|jaipur|udaipur|agra|santorini|bali/i, factor: 1.08 },
  { match: /manali|munnar|coorg|rural|village/i, factor: 0.86 },
];

/**
 * Live providers occasionally hang. A destination should still open quickly,
 * so every optional enrichment gets a hard budget and a graceful fallback.
 */
async function settle<T, F>(promise: Promise<T>, ms: number, fallback: F): Promise<T | F> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race<T | F>([
      promise.catch(() => fallback),
      new Promise<F>((resolve) => {
        timer = setTimeout(() => resolve(fallback), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function costFactor(name: string, countryCode?: string): number {
  const country = COUNTRY_MULTIPLIER[(countryCode ?? '').toUpperCase()] ?? 1.6;
  const city = CITY_PREMIUM.find((entry) => entry.match.test(name))?.factor ?? 1;
  return country * city;
}

function rates(factor: number): Record<TravelStyle, number> {
  return {
    budget: roundTo(1200 * factor, 50),
    standard: roundTo(2800 * factor, 50),
    luxury: roundTo(9000 * factor, 50),
  };
}

function rateSet(factor: number, base: [number, number, number]) {
  return {
    budget: roundTo(base[0] * factor, 50),
    standard: roundTo(base[1] * factor, 50),
    luxury: roundTo(base[2] * factor, 50),
  };
}

function bestTimeFor(lat: number): string {
  const abs = Math.abs(lat);
  const south = lat < 0;
  if (abs < 20) return south ? 'May – September' : 'November – February';
  if (abs < 32) return south ? 'October – April' : 'October – March';
  if (abs < 48) return south ? 'November – March' : 'May – September';
  return south ? 'December – February' : 'June – August';
}

function inferTags(text: string): Interest[] {
  const haystack = text.toLowerCase();
  const tags = new Set<Interest>();
  const add = (tag: Interest, words: string[]) => {
    if (words.some((word) => haystack.includes(word))) tags.add(tag);
  };
  add('history', ['fort', 'palace', 'museum', 'historic', 'heritage', 'ruins', 'monument', 'dynasty']);
  add('nature', ['beach', 'lake', 'mountain', 'valley', 'forest', 'park', 'waterfall', 'river', 'hill']);
  add('food', ['food', 'cuisine', 'restaurant', 'market', 'bazaar', 'street food', 'cafe', 'thali']);
  add('adventure', ['trek', 'hike', 'rafting', 'paraglid', 'adventure', 'safari', 'diving', 'surf']);
  add('spiritual', ['temple', 'church', 'mosque', 'monastery', 'shrine', 'spiritual', 'pilgrimage']);
  add('shopping', ['shopping', 'bazaar', 'market', 'mall', 'handicraft', 'souvenir']);
  add('photography', ['viewpoint', 'sunset', 'sunrise', 'photograph', 'scenic', 'panorama']);
  if (tags.size === 0) {
    tags.add('nature');
    tags.add('photography');
  }
  return [...tags];
}

function hubFares(factor: number) {
  return {
    cab: [roundTo(350 * factor, 25), roundTo(600 * factor, 25)] as [number, number],
    auto: [roundTo(100 * factor, 10), roundTo(220 * factor, 10)] as [number, number],
    bus: [roundTo(30 * factor, 5), roundTo(80 * factor, 5)] as [number, number],
  };
}

function commonsUrl(file: string): string {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(
    file.replace(/ /g, '_'),
  )}?width=1400`;
}

function localOptions(name: string, countryCode: string, factor: number): LocalTransportOption[] {
  const india = countryCode.toUpperCase() === 'IN';
  const options: LocalTransportOption[] = [];

  if (india) {
    options.push({
      id: 'live-auto',
      mode: 'auto',
      name: 'Auto-rickshaw',
      fare: `₹${roundTo(100 * factor, 10)}–${roundTo(250 * factor, 10)} for 5 km`,
      tips: [
        'Ask for the meter or agree on the fare before getting in.',
        'Keep small notes handy; drivers rarely carry change.',
      ],
      apps: ['Ola', 'Uber Auto', 'Rapido'],
    });
    if (/delhi|mumbai|bengaluru|bangalore|chennai|kolkata|hyderabad|jaipur|kochi|lucknow|pune|ahmedabad|noida|gurugram/i.test(name)) {
      options.push({
        id: 'live-metro',
        mode: 'metro',
        name: 'Metro',
        fare: `₹${roundTo(20 * factor, 5)}–${roundTo(60 * factor, 5)} per ride`,
        tips: ['A day pass usually pays off after four rides.', 'Avoid the 8–10 am and 6–8 pm crush.'],
        apps: ['City metro app', 'Google Maps transit'],
      });
    }
    options.push({
      id: 'live-bus',
      mode: 'bus',
      name: 'City bus',
      fare: `₹${roundTo(15 * factor, 5)}–${roundTo(40 * factor, 5)} per ride`,
      tips: ['Carry exact change; conductors may not accept cards.', 'Routes are frequent but slow at peak hours.'],
      apps: ['City bus app', 'Transit'],
    });
    options.push({
      id: 'live-cab',
      mode: 'cab',
      name: 'App cab',
      fare: `₹${roundTo(250 * factor, 25)}–${roundTo(600 * factor, 25)} for 8 km`,
      tips: ['Compare app prices during surge.', 'Use the in-app SOS and share your trip.'],
      apps: ['Uber', 'Ola', 'inDrive'],
    });
  } else {
    options.push({
      id: 'live-metro',
      mode: 'metro',
      name: 'Metro / light rail',
      fare: `≈ ₹${roundTo(120 * factor, 10)}–${roundTo(320 * factor, 10)} per ride`,
      tips: ['Tap in and out with the same card.', 'Off-peak fares can be cheaper.'],
      apps: ['City transit app', 'Google Maps transit'],
    });
    options.push({
      id: 'live-bus',
      mode: 'bus',
      name: 'City bus',
      fare: `≈ ₹${roundTo(80 * factor, 10)}–${roundTo(180 * factor, 10)} per ride`,
      tips: ['Buy a stored-value card for discounts.', 'Validate your ticket before boarding.'],
      apps: ['City transit app'],
    });
    options.push({
      id: 'live-cab',
      mode: 'cab',
      name: 'Taxi / ride-hail',
      fare: `≈ ₹${roundTo(400 * factor, 25)}–${roundTo(1100 * factor, 25)} for 8 km`,
      tips: ['Use the official app or a licensed rank.', 'Agree the fare or insist on the meter.'],
      apps: ['Uber', 'Bolt', 'Local taxi app'],
    });
  }

  return options;
}

export async function buildLiveDestination(input: {
  lat: number;
  lng: number;
  name?: string;
  signal?: AbortSignal;
}): Promise<DestinationPayload> {
  const { lat, lng, name, signal } = input;
  const updatedAt = new Date().toISOString();

  const [place, profile, guide, photos] = await Promise.all([
    settle(reversePlace(lat, lng, signal), 4500, null),
    settle(getDestinationProfile(lat, lng, name, signal), 5000, null),
    settle(getVoyageGuide(lat, lng, name, signal), 5000, null),
    settle(nearbyCommonsPhotos(lat, lng, 12000, 16, signal), 4000, []),
  ]);

  const displayName = name?.trim() || place?.name || guide?.title || profile?.title || 'Pinned destination';
  const country = place?.country ?? 'Unknown';
  const countryCode = place?.countryCode ?? '';
  const state = place?.state ?? place?.country ?? 'Nearby';
  const factor = costFactor(displayName, countryCode);
  const guideText = guide?.extract ?? '';
  const description =
    firstSentences(guideText || profile?.extract || '', 380) ||
    `A live OpenStreetMap pick at ${lat.toFixed(3)}, ${lng.toFixed(3)}. Nearby attractions, photos and weather are refreshed from public data sources.`;
  const tagline =
    cleanHtml(profile?.description ?? '') ||
    (guideText ? firstSentences(guideText, 110) : '') ||
    `Live guide for ${displayName}${state ? `, ${state}` : ''}`;

  const voyageHighlights = (guide?.listings ?? [])
    .filter((listing) => ['see', 'do', 'buy', 'eat'].includes(listing.type))
    .map((listing) => listing.name);
  const nearbyTitles = (profile?.nearby ?? [])
    .filter((page) => page.title.toLowerCase() !== displayName.toLowerCase())
    .map((page) => page.title);
  const highlightNames = [...new Set([...voyageHighlights, ...nearbyTitles])].slice(0, 4);
  const highlights =
    highlightNames.length > 0
      ? highlightNames.map((title) => `See ${title}`)
      : [
          `Walk the area around ${displayName}`,
          'Check the live places list for what is closest',
          'Catch golden hour at a nearby viewpoint',
        ];

  const listingImages = (guide?.listings ?? [])
    .filter((listing) => Boolean(listing.image))
    .slice(0, 6)
    .map((listing) => commonsUrl(listing.image as string));
  const gallery = [...new Set([...listingImages, ...photos.map((photo) => photo.url)])].slice(0, 5);
  const heroImage = profile?.image ?? gallery[0] ?? '';
  const fares = hubFares(factor);
  const travelStops = (guide?.listings ?? []).filter((listing) =>
    ['see', 'do', 'eat', 'buy'].includes(listing.type),
  ).length;

  const meta: DataMeta = {
    source: 'live',
    updatedAt,
    providers: [
      'OpenStreetMap Nominatim',
      'Wikivoyage',
      'Wikipedia',
      'Wikimedia Commons',
    ],
    attribution: ATTRIBUTION,
  };

  const hubs = {
    airport: `the nearest airport to ${displayName}`,
    railhead: `the nearest railway station to ${displayName}`,
    busStand: `the central bus stand in ${displayName}`,
    cityNote:
      countryCode === 'IN'
        ? 'Autos are cheapest for short hops; app cabs are easier after dark.'
        : 'Use the metro or a licensed taxi for longer hops; walking is best in the old town.',
    lastMile: fares,
  };

  const destination: Destination = {
    id: `live-${slug(displayName)}-${lat.toFixed(2)}-${lng.toFixed(2)}`,
    name: displayName,
    state,
    country,
    tagline,
    description,
    coords: { lat, lng },
    heroImage,
    gallery,
    bestTime: bestTimeFor(lat),
    idealDays: clamp(2 + Math.round(travelStops / 8), 2, 5),
    tags: inferTags(`${description} ${tagline} ${voyageHighlights.join(' ')}`),
    highlights,
    stayPerNight: rates(factor),
    foodPerDay: rateSet(factor, [450, 900, 2200]),
    localTransportPerDay: rateSet(factor, [250, 550, 1400]),
    activitiesPerPerson: rateSet(factor, [700, 1400, 3200]),
    shoppingPerPerson: rateSet(factor, [400, 1000, 3000]),
    hubs,
    local: localOptions(displayName, countryCode, factor),
    live: true,
    meta,
  };

  return { destination, meta };
}

/** Exposed for tests: the distance between a destination anchor and a POI. */
export function distanceFromDestination(
  coords: { lat: number; lng: number },
  point: { lat: number; lng: number },
): number {
  return distanceKm(coords, point);
}

export function stableRating(seed: string): number {
  return Number((3.9 + hashString(seed) * 0.9).toFixed(1));
}
