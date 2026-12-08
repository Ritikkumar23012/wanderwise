import { getPlacesForDestination } from '@/data';
import type { Destination, Place, PlaceCategory } from '@/types';
import { isAbortError, respond } from '@/services/api';
import { liveGet } from '@/services/liveApi';

export type PlaceSort = 'distance' | 'popularity' | 'cost';

export interface PlaceFilters {
  maxDistanceKm?: number;
  categories?: PlaceCategory[];
  fee?: 'all' | 'free' | 'paid';
  familyOnly?: boolean;
  sortBy?: PlaceSort;
}

export function filterPlaces(places: Place[], filters: PlaceFilters): Place[] {
  const {
    maxDistanceKm = 150,
    categories = [],
    fee = 'all',
    familyOnly = false,
    sortBy = 'popularity',
  } = filters;

  const filtered = places.filter((place) => {
    if (place.distanceKm > maxDistanceKm) return false;
    if (categories.length > 0 && !categories.includes(place.category)) return false;
    if (fee === 'free' && place.entryFee > 0) return false;
    if (fee === 'paid' && place.entryFee === 0) return false;
    if (familyOnly && !place.familyFriendly) return false;
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'distance') return a.distanceKm - b.distanceKm;
    if (sortBy === 'cost') return a.entryFee - b.entryFee;
    return b.popularity - a.popularity;
  });
}

export function getPlaces(destinationId: string, filters: PlaceFilters = {}): Place[] {
  return filterPlaces(getPlacesForDestination(destinationId), filters);
}

export async function listPlaces(
  destinationId: string,
  filters: PlaceFilters = {},
  signal?: AbortSignal,
): Promise<Place[]> {
  return respond(getPlaces(destinationId, filters), signal, 320);
}

/** Live places from Wikivoyage/Overpass, with the curated catalogue as fallback. */
export async function listPlacesForDestination(
  destination: Destination,
  filters: PlaceFilters = {},
  signal?: AbortSignal,
): Promise<Place[]> {
  try {
    const data = await liveGet<{ places: Place[] }>(
      '/places',
      {
        lat: destination.coords.lat,
        lng: destination.coords.lng,
        name: destination.name,
      },
      signal,
    );
    if (data.places.length > 0) return filterPlaces(data.places, filters);
  } catch (error) {
    if (isAbortError(error)) throw error;
  }
  return respond(getPlaces(destination.id, filters), signal, 260);
}
