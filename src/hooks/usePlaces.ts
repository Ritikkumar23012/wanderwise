import { useAsync } from '@/hooks/useAsync';
import { listPlacesForDestination } from '@/services/placesService';
import { listPhotoSpotsForDestination } from '@/services/photoSpotsService';
import type { Destination } from '@/types';

export function usePlaces(destination: Destination | null | undefined) {
  return useAsync(
    (signal) => listPlacesForDestination(destination as Destination, {}, signal),
    [destination?.id, destination?.coords.lat, destination?.coords.lng],
    { enabled: Boolean(destination) },
  );
}

export function usePhotoSpots(destination: Destination | null | undefined) {
  return useAsync(
    (signal) => listPhotoSpotsForDestination(destination as Destination, {}, signal),
    [destination?.id, destination?.coords.lat, destination?.coords.lng],
    { enabled: Boolean(destination) },
  );
}
