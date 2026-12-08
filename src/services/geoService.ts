import type { GeocodeResult, LatLng } from '@/types';
import { liveGet } from '@/services/liveApi';

export async function searchLocations(
  query: string,
  signal?: AbortSignal,
): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const data = await liveGet<{ results: GeocodeResult[] }>('/search', { q: trimmed, limit: 7 }, signal);
  return data.results;
}

export async function reverseLocation(
  point: LatLng,
  signal?: AbortSignal,
): Promise<GeocodeResult> {
  const data = await liveGet<{ place: GeocodeResult }>(
    '/reverse',
    { lat: point.lat, lng: point.lng },
    signal,
  );
  return data.place;
}

export function geolocationErrorMessage(error: GeolocationPositionError): string {
  if (error.code === error.PERMISSION_DENIED) {
    return 'Location permission was blocked. Search for a place or click the map instead.';
  }
  if (error.code === error.POSITION_UNAVAILABLE) {
    return 'Your location is unavailable right now. Search for a place or click the map.';
  }
  return 'Finding your location timed out. Search for a place or click the map.';
}

export function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('This browser does not support geolocation. Search for a place instead.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 12000,
      maximumAge: 60_000,
    });
  });
}
