import { getPhotoSpotsForDestination } from '@/data';
import type { Destination, PhotoGenre, PhotoSpot } from '@/types';
import { isAbortError, respond } from '@/services/api';
import { liveGet } from '@/services/liveApi';

export interface PhotoFilters {
  genres?: PhotoGenre[];
  onlyInstagram?: boolean;
  onlyHidden?: boolean;
  onlyFree?: boolean;
}

export function filterPhotoSpots(
  spots: PhotoSpot[],
  filters: PhotoFilters,
): PhotoSpot[] {
  const { genres = [], onlyInstagram = false, onlyHidden = false, onlyFree = false } = filters;
  return spots.filter((spot) => {
    if (genres.length > 0 && !genres.some((genre) => spot.genres.includes(genre))) {
      return false;
    }
    if (onlyInstagram && !spot.instagramFavorite) return false;
    if (onlyHidden && !spot.hiddenGem) return false;
    if (onlyFree && spot.entryFee > 0) return false;
    return true;
  });
}

export function getPhotoSpots(destinationId: string, filters: PhotoFilters = {}): PhotoSpot[] {
  return filterPhotoSpots(getPhotoSpotsForDestination(destinationId), filters);
}

export async function listPhotoSpots(
  destinationId: string,
  filters: PhotoFilters = {},
  signal?: AbortSignal,
): Promise<PhotoSpot[]> {
  return respond(getPhotoSpots(destinationId, filters), signal, 300);
}

/** Live Wikimedia/Wikivoyage photo spots, falling back to the curated set. */
export async function listPhotoSpotsForDestination(
  destination: Destination,
  filters: PhotoFilters = {},
  signal?: AbortSignal,
): Promise<PhotoSpot[]> {
  try {
    const data = await liveGet<{ photos: PhotoSpot[] }>(
      '/photos',
      {
        lat: destination.coords.lat,
        lng: destination.coords.lng,
        name: destination.name,
      },
      signal,
    );
    if (data.photos.length > 0) return filterPhotoSpots(data.photos, filters);
  } catch (error) {
    if (isAbortError(error)) throw error;
  }
  return respond(getPhotoSpots(destination.id, filters), signal, 280);
}
