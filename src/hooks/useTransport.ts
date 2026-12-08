import { useAsync } from '@/hooks/useAsync';
import { getTransportPlan } from '@/services/transportService';
import type { Destination, LatLng, TravelStyle } from '@/types';
import { travelersCount } from '@/utils/budget';

export function useTransport(
  destination: Destination | null | undefined,
  origin: string,
  style: TravelStyle,
  adults: number,
  children: number,
  originCoords?: LatLng,
) {
  const travelers = travelersCount({ adults, children });
  return useAsync(
    (signal) =>
      getTransportPlan(
        {
          destination: destination as Destination,
          origin,
          travelers,
          style,
          originCoords,
        },
        signal,
      ),
    [
      destination?.id,
      destination?.coords.lat,
      destination?.coords.lng,
      origin,
      originCoords?.lat,
      originCoords?.lng,
      style,
      travelers,
    ],
    { enabled: Boolean(destination) },
  );
}
