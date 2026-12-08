import { destinations } from '@/data';
import { registerDestination } from '@/data/liveDestinations';
import type { Destination, LatLng } from '@/types';
import { respond } from '@/services/api';
import { liveGet } from '@/services/liveApi';

const normalize = (value: string) => value.trim().toLowerCase();

export async function listDestinations(signal?: AbortSignal): Promise<Destination[]> {
  return respond(destinations, signal, 220);
}

export async function getDestination(
  id: string | null | undefined,
  signal?: AbortSignal,
): Promise<Destination | undefined> {
  return respond(
    destinations.find((destination) => destination.id === id),
    signal,
    160,
  );
}

export async function searchDestinations(
  query: string,
  signal?: AbortSignal,
): Promise<Destination[]> {
  const value = normalize(query);
  if (!value) return respond(destinations, signal, 120);
  const results = destinations.filter((destination) => {
    const haystack = normalize(
      [destination.name, destination.state, destination.tagline, ...destination.tags].join(' '),
    );
    return haystack.includes(value);
  });
  return respond(results, signal, 160);
}

export async function popularDestinations(signal?: AbortSignal): Promise<Destination[]> {
  return respond([...destinations].sort((a, b) => a.idealDays - b.idealDays), signal, 220);
}

export interface LiveDestinationInput extends LatLng {
  name?: string;
}

/**
 * Builds a complete destination from the live API. The result is registered in
 * the destination cache so every synchronous `getDestinationById` call works.
 */
export async function getLiveDestination(
  input: LiveDestinationInput,
  signal?: AbortSignal,
): Promise<Destination> {
  const data = await liveGet<{ destination: Destination }>(
    '/destination',
    { lat: input.lat, lng: input.lng, name: input.name },
    signal,
  );
  registerDestination(data.destination);
  return data.destination;
}
