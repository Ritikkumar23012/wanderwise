import type { Destination, GeocodeResult, TravelStyle } from '@/types';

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

function round(value: number, step = 50): number {
  return Math.round(value / step) * step;
}

function slug(value: string): string {
  return (
    value
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 42) || 'pinned-place'
  );
}

function rates(factor: number, base: [number, number, number]): Record<TravelStyle, number> {
  return {
    budget: round(base[0] * factor),
    standard: round(base[1] * factor),
    luxury: round(base[2] * factor),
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

export function liveDestinationId(name: string, lat: number, lng: number): string {
  return `live-${slug(name)}-${lat.toFixed(2)}-${lng.toFixed(2)}`;
}

/**
 * Offline safety net for a map pick. The live API supplies richer data when it
 * is running; this keeps the planner usable when the API is unreachable.
 */
export function buildEstimatedDestination(result: GeocodeResult): Destination {
  const name = result.name?.trim() || result.label?.split(',')[0]?.trim() || 'Pinned place';
  const country = result.country ?? 'Unknown';
  const factor = COUNTRY_MULTIPLIER[(result.countryCode ?? '').toUpperCase()] ?? 1.6;
  const india = result.countryCode?.toUpperCase() === 'IN';
  const state = result.state ?? result.country ?? 'Nearby';
  const id = liveDestinationId(name, result.lat, result.lng);

  return {
    id,
    name,
    state,
    country,
    tagline: `Map pick near ${name}${state ? `, ${state}` : ''}`,
    description: `${name} was selected on the map at ${result.lat.toFixed(
      3,
    )}, ${result.lng.toFixed(3)}. The live data service is offline, so transport, budget and packing use estimated rates for this area. Reconnect and pick the point again to load nearby places, photos and the forecast.`,
    coords: { lat: result.lat, lng: result.lng },
    heroImage: id,
    gallery: [],
    bestTime: bestTimeFor(result.lat),
    idealDays: 3,
    tags: ['nature', 'photography', 'history'],
    highlights: [
      'Explore the compact area around your pin',
      'Check live places once the data service is back',
      'Save a golden-hour slot for the nearest viewpoint',
    ],
    stayPerNight: rates(factor, [1200, 2800, 9000]),
    foodPerDay: rates(factor, [450, 900, 2200]),
    localTransportPerDay: rates(factor, [250, 550, 1400]),
    activitiesPerPerson: rates(factor, [700, 1400, 3200]),
    shoppingPerPerson: rates(factor, [400, 1000, 3000]),
    hubs: {
      airport: `the nearest airport to ${name}`,
      railhead: `the nearest railway station to ${name}`,
      busStand: `the central bus stand in ${name}`,
      cityNote: india
        ? 'Autos are cheapest for short hops; app cabs are easier after dark.'
        : 'Use the metro or a licensed taxi for longer hops; walking is best in the old town.',
      lastMile: {
        cab: [round(350 * factor, 25), round(600 * factor, 25)],
        auto: [round(100 * factor, 10), round(220 * factor, 10)],
        bus: [round(30 * factor, 5), round(80 * factor, 5)],
      },
    },
    live: false,
    meta: {
      source: 'estimated',
      updatedAt: new Date().toISOString(),
      providers: ['OpenStreetMap Nominatim', 'WanderWise estimate'],
      attribution: 'Estimated locally because the live data service was unavailable.',
    },
  };
}
