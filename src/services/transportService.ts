import {
  cities,
  getLocalTransport,
  getTransportHub,
  transport as transportData,
} from '@/data';
import type {
  Destination,
  LatLng,
  LocalTransportOption,
  RouteMode,
  RouteStep,
  TransportHubInfo,
  TransportMode,
  TransportOption,
  TransportPlan,
  TravelStyle,
  TripDirection,
} from '@/types';
import type { TransportModeConfig } from '@/data';
import { isAbortError, respond } from '@/services/api';
import { liveGet } from '@/services/liveApi';
import { haversineKm } from '@/utils/geo';
import { formatCurrency } from '@/utils/currency';
import { perPersonMid, recommendTransportId, scoreOptions } from '@/utils/transport';
import { durationLabel } from '@/utils/date';

const FALLBACK_DISTANCE: Record<string, number> = {
  jaipur: 950,
  goa: 1100,
  manali: 1300,
};

const FALLBACK_HUBS: TransportHubInfo = {
  airport: 'the nearest airport',
  railhead: 'the nearest major railway station',
  busStand: 'the central bus stand',
  cityNote: 'Local autos are the cheapest way to cover short hops.',
  lastMile: { cab: [350, 600], auto: [100, 220], bus: [30, 80] },
};

const normalize = (value: string) => value.trim().toLowerCase();

function findOriginCity(origin: string) {
  const value = normalize(origin);
  if (!value) return undefined;
  return cities.find((city) => {
    const name = normalize(city.name);
    return value === name || value.includes(name) || (name.length > 3 && name.includes(value));
  });
}

function roundTo(value: number, step = 50): number {
  return Math.max(0, Math.round(value / step) * step);
}

function inr(min: number, max: number): string {
  return `${formatCurrency(min)}–${formatCurrency(max)}`;
}

function hubFare(
  lastMile: [number, number],
): string {
  return inr(lastMile[0], lastMile[1]);
}

export interface TransportPlanInput {
  destination: Destination;
  origin: string;
  travelers: number;
  style: TravelStyle;
  /** Coordinates from the map picker; enables live OSRM routing. */
  originCoords?: LatLng;
  /** Real road distance resolved by the API. */
  roadDistanceKm?: number;
  routeMeta?: TransportPlan['routeMeta'];
}

interface StepContext {
  origin: string;
  destination: Destination;
  hubs: TransportHubInfo;
  config: TransportModeConfig;
  direction: TripDirection;
  durationMinutes: number;
  distanceKm: number;
  priceMin: number;
  priceMax: number;
  travelers: number;
}

interface StepParts {
  access: RouteStep;
  main: RouteStep;
  egress: RouteStep;
}

function buildSteps(context: StepContext): RouteStep[] {
  const { origin, destination, hubs, config, direction, durationMinutes, priceMin, priceMax } =
    context;
  const going = direction === 'going';
  const mode = config.mode;
  const accessMinutes = mode === 'flight' ? 45 : mode === 'train' ? 35 : 20;
  const egressMinutes = mode === 'flight' ? 30 : 20;
  const mainMinutes = Math.max(25, durationMinutes - accessMinutes - egressMinutes);
  const prefix = direction;

  const parts: StepParts = {
    access: {
      id: `${prefix}-access`,
      mode: 'cab',
      title: going ? `Reach ${origin} ${mode === 'train' ? 'railway station' : mode === 'bus' ? 'bus stand' : 'airport'}` : `Head home from ${origin}`,
      detail: going
        ? `Take an app cab or auto from your address in ${origin} to the ${mode === 'train' ? 'station' : mode === 'bus' ? 'bus stand' : 'airport'}.`
        : `Arrive at ${origin} and take an app cab or auto to your address.`,
      durationMinutes: accessMinutes,
      costNote: mode === 'car' || mode === 'bike' ? undefined : inr(180, 420),
      tip: 'Build in a 20-minute buffer for traffic and ticket checks.',
    },
    main: {
      id: `${prefix}-main`,
      mode: mode as RouteMode,
      title: '',
      detail: '',
      durationMinutes: mainMinutes,
      costNote: '',
      tip: '',
    },
    egress: {
      id: `${prefix}-egress`,
      mode: 'auto',
      title: going ? `${hubs.airport} → your stay` : `Hotel → ${hubs.airport}`,
      detail: going
        ? `Prepaid taxi or app cab from the arrivals area to your hotel in ${destination.name}.`
        : `Leave with a 2-hour buffer and take a prepaid taxi from your hotel to the airport.`,
      durationMinutes: egressMinutes,
      costNote: hubFare(hubs.lastMile.cab),
      tip: 'Use the official prepaid counter; ignore touts inside the terminal.',
    },
  };

  switch (mode) {
    case 'flight':
      parts.main.title = going
        ? `Fly ${origin} → ${destination.name}`
        : `Fly ${destination.name} → ${origin}`;
      parts.main.detail = `Direct service to ${hubs.airport}. Security and boarding take about an hour; the flight itself is short.`;
      parts.main.costNote = 'Included in the fare';
      parts.main.tip = 'Choose a window seat on the left for the best approach views.';
      parts.access.title = going ? `Reach ${origin} airport` : `${origin} airport → home`;
      parts.egress.mode = 'cab';
      parts.egress.title = going
        ? `${hubs.airport} → your stay`
        : `Hotel → ${hubs.airport}`;
      break;

    case 'train':
      parts.access.title = going
        ? `Reach ${origin} railway station`
        : `${origin} railway station → home`;
      parts.main.title = going
        ? `Board the train to ${hubs.railhead}`
        : `Board the train to ${origin}`;
      parts.main.detail = going
        ? `${config.frequency}. Overnight services are the sweet spot on this route.`
        : `Return service from ${hubs.railhead}. Keep an eye on platform changes.`;
      parts.main.costNote = 'Included in the ticket';
      parts.main.tip = 'Book a side-lower berth for luggage security and legroom.';
      parts.egress.mode = 'auto';
      parts.egress.title = going
        ? `${hubs.railhead} → hotel`
        : `Hotel → ${hubs.railhead}`;
      parts.egress.detail = going
        ? `Take a prepaid auto from ${hubs.railhead} to your stay in ${destination.name}.`
        : `Take an auto to ${hubs.railhead} in time for your return train.`;
      parts.egress.costNote = hubFare(hubs.lastMile.auto);
      parts.egress.tip = 'Autos outside the station quote high — walk to the prepaid booth.';
      break;

    case 'bus':
      parts.access.title = going
        ? `Reach ${origin} bus stand`
        : `${origin} bus stand → home`;
      parts.access.mode = 'auto';
      parts.main.title = going
        ? `Overnight coach to ${destination.name}`
        : `Overnight coach to ${origin}`;
      parts.main.detail = going
        ? `${config.frequency} from ${hubs.busStand}. Choose an AC sleeper for the long haul.`
        : `Board at ${hubs.busStand}. Choose an AC sleeper and keep a light blanket handy.`;
      parts.main.costNote = 'Included in the ticket';
      parts.main.tip = 'Carry a light blanket; AC sleepers get cold at night.';
      parts.egress.mode = 'auto';
      parts.egress.title = going
        ? `${hubs.busStand} → hotel`
        : `Hotel → ${hubs.busStand}`;
      parts.egress.detail = going
        ? `A short auto ride from ${hubs.busStand} to your hotel.`
        : `Take an auto to ${hubs.busStand} and arrive 20 minutes before departure.`;
      parts.egress.costNote = hubFare(hubs.lastMile.auto);
      parts.egress.tip = 'Keep your ticket screenshot offline; networks are patchy on the highway.';
      break;

    case 'car':
      parts.access = {
        id: `${prefix}-access`,
        mode: 'car',
        title: going ? `Pickup at ${origin}` : `Check out & load up`,
        detail: going
          ? 'A self-drive or chauffeur-driven cab picks you up from your address.'
          : 'Pack the car, check out and start early to avoid city traffic.',
        durationMinutes: 10,
        tip: 'Save the driver’s number and share your live location with someone at home.',
      };
      parts.main.title = going ? `Drive to ${destination.name}` : `Drive back to ${origin}`;
      parts.main.detail = `${Math.round(context.distanceKm)} km on the fastest highway route. Plan a chai stop every two hours.`;
      parts.main.costNote = `Fuel & tolls ${inr(priceMin, priceMax)}`;
      parts.main.tip = 'Start by 5 am to clear the city and reach before dark.';
      parts.egress = {
        id: `${prefix}-egress`,
        mode: 'car',
        title: going ? 'Park & check in' : `Drop at your address in ${origin}`,
        detail: going
          ? 'Park at the hotel or a nearby paid lot; most hotels include parking.'
          : 'Drop the car at the rental desk or your home and wrap up the trip.',
        durationMinutes: 15,
        costNote: going ? 'Parking ₹100–300/day' : undefined,
      };
      break;

    case 'bike':
      parts.access = {
        id: `${prefix}-access`,
        mode: 'bike',
        title: going ? `Gear up in ${origin}` : 'Pack the bike',
        detail: going
          ? 'Check tyre pressure, chain and brakes. Carry a rain liner and a basic toolkit.'
          : 'Check the bike, secure your luggage and top up the tank before leaving.',
        durationMinutes: 20,
        tip: 'Book a hotel with secure parking before you leave.',
      };
      parts.main.title = going ? `Ride to ${destination.name}` : `Ride back to ${origin}`;
      parts.main.detail = `${Math.round(context.distanceKm)} km via scenic highways. Break every 90 minutes and avoid night riding in the hills.`;
      parts.main.costNote = `Fuel ${inr(priceMin, priceMax)}`;
      parts.main.tip = 'Carry a puncture kit and a paper copy of your licence and insurance.';
      parts.egress = {
        id: `${prefix}-egress`,
        mode: 'bike',
        title: going ? 'Park & freshen up' : 'Unpack at home',
        detail: going
          ? 'Park in a covered, secure spot and give the bike a quick once-over.'
          : 'Unpack, stretch, and give the bike a wash before the next ride.',
        durationMinutes: 15,
      };
      break;
  }

  // Return journeys show egress → main → access so the direction reads naturally.
  const steps = [parts.access, parts.main, parts.egress];
  return going ? steps : [parts.egress, parts.main, parts.access];
}

function buildOption(
  config: TransportModeConfig,
  input: TransportPlanInput,
  hubs: TransportHubInfo,
  airDistance: number,
  roadDistance: number,
  direction: TripDirection,
): TransportOption {
  const travelers = Math.max(1, input.travelers);
  const distance =
    config.mode === 'flight' ? airDistance * config.distanceMultiplier : roadDistance * config.distanceMultiplier;
  let duration =
    config.overheadMinutes + (distance / config.speedKmph) * 60;
  if (config.mode === 'car' || config.mode === 'bike') {
    duration += Math.floor(roadDistance / 200) * 30;
  }
  duration = Math.max(35, Math.round(duration / 5) * 5);

  let priceMin = config.baseFare.min + config.perKm.min * distance;
  let priceMax = config.baseFare.max + config.perKm.max * distance;
  if (config.pricing === 'perPerson') {
    priceMin = Math.max(150, priceMin);
    priceMax = Math.max(priceMin + 100, priceMax);
  } else {
    priceMin = Math.max(200, priceMin);
    priceMax = Math.max(priceMin + 200, priceMax);
  }
  priceMin = roundTo(priceMin);
  priceMax = roundTo(priceMax);

  return {
    id: `${input.destination.id}-${config.mode}${direction === 'return' ? '-return' : ''}`,
    mode: config.mode,
    label: config.label,
    direction,
    distanceKm: Math.round(distance),
    durationMinutes: duration,
    priceMin,
    priceMax,
    pricing: config.pricing,
    comfort: config.comfort,
    frequency: config.frequency,
    pros: config.pros,
    cons: config.cons,
    bestFor: config.bestFor,
    recommendedForStyles: config.recommendedForStyles,
    steps: buildSteps({
      origin: input.origin,
      destination: input.destination,
      hubs,
      config,
      direction,
      durationMinutes: duration,
      distanceKm: distance,
      priceMin,
      priceMax,
      travelers,
    }),
    score: 0,
    recommended: false,
  };
}

/** Synchronous planner so budget/transport screens can share the same numbers. */
export function buildTransportPlan(input: TransportPlanInput): TransportPlan {
  const hubs = input.destination.hubs ?? getTransportHub(input.destination.id) ?? FALLBACK_HUBS;
  const local = input.destination.local?.length
    ? input.destination.local
    : getLocalTransport(input.destination.id);
  const originCity = findOriginCity(input.origin);
  const originCoords = input.originCoords ?? originCity?.coords;
  const airDistance = originCoords
    ? haversineKm(originCoords, input.destination.coords)
    : (FALLBACK_DISTANCE[input.destination.id] ?? 900) / 1.2;
  const roadDistance =
    input.roadDistanceKm ??
    (originCoords
      ? Math.max(25, airDistance * 1.22)
      : FALLBACK_DISTANCE[input.destination.id] ?? 900);

  const going = scoreOptions(
    transportData.modes.map((config) =>
      buildOption(config, input, hubs, airDistance, roadDistance, 'going'),
    ),
    input.travelers,
    input.style,
  );
  const returning = scoreOptions(
    transportData.modes.map((config) =>
      buildOption(config, input, hubs, airDistance, roadDistance, 'return'),
    ),
    input.travelers,
    input.style,
  );

  const recommendedGoingId = recommendTransportId(going, input.travelers, input.style);
  const recommendedReturnId =
    returning.find((option) => option.mode === going.find((item) => item.id === recommendedGoingId)?.mode)?.id ??
    recommendTransportId(returning, input.travelers, input.style);

  return {
    origin: input.origin.trim() || 'your city',
    destination: input.destination,
    originKnown: Boolean(originCity || input.originCoords),
    distanceKm: Math.round(roadDistance),
    going,
    returning,
    recommendedGoingId,
    recommendedReturnId,
    local,
    hubs,
    routeMeta: input.routeMeta,
  };
}

interface LiveRoute {
  distanceKm: number;
  durationMinutes: number;
  source: 'live' | 'estimated';
  updatedAt: string;
}

export async function getTransportPlan(
  input: TransportPlanInput,
  signal?: AbortSignal,
): Promise<TransportPlan> {
  let roadDistanceKm: number | undefined;
  let routeMeta: TransportPlan['routeMeta'];
  const from = input.originCoords ?? findOriginCity(input.origin)?.coords;

  if (from) {
    try {
      const route = await liveGet<LiveRoute>(
        '/route',
        {
          fromLat: from.lat,
          fromLng: from.lng,
          toLat: input.destination.coords.lat,
          toLng: input.destination.coords.lng,
        },
        signal,
      );
      if (Number.isFinite(route.distanceKm) && route.distanceKm > 0) {
        roadDistanceKm = route.distanceKm;
        routeMeta = {
          source: route.source,
          distanceKm: route.distanceKm,
          durationMinutes: route.durationMinutes,
          updatedAt: route.updatedAt,
        };
      }
    } catch (error) {
      if (isAbortError(error)) throw error;
    }
  }

  return respond(
    buildTransportPlan({ ...input, roadDistanceKm, routeMeta }),
    signal,
    240,
  );
}

export function selectedOptions(
  plan: TransportPlan,
  selected?: { goingId: string; returnId: string } | null,
): { going: TransportOption; returning: TransportOption } {
  return {
    going:
      plan.going.find((option) => option.id === selected?.goingId) ??
      plan.going.find((option) => option.id === plan.recommendedGoingId) ??
      plan.going[0],
    returning:
      plan.returning.find((option) => option.id === selected?.returnId) ??
      plan.returning.find((option) => option.id === plan.recommendedReturnId) ??
      plan.returning[0],
  };
}

export function transportBadge(option: TransportOption, travelers: number): string {
  return `${option.label} · ${formatCurrency(perPersonMid(option, travelers))} pp · ${durationLabel(option.durationMinutes)}`;
}

export function localTransportFor(destinationId: string): LocalTransportOption[] {
  return getLocalTransport(destinationId);
}
