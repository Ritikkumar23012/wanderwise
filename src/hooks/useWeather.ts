import { useAsync } from '@/hooks/useAsync';
import { getForecastForDestination } from '@/services/weatherService';
import type { Destination } from '@/types';

export function useWeather(
  destination: Destination | null | undefined,
  startDate: string,
  days: number,
) {
  return useAsync(
    (signal) =>
      getForecastForDestination(destination as Destination, startDate, days, signal),
    [destination?.id, destination?.coords.lat, destination?.coords.lng, startDate, days],
    { enabled: Boolean(destination) },
  );
}
