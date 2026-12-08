import { getDestination, listDestinations } from '@/services/destinationService';
import { useAsync } from '@/hooks/useAsync';

export function useDestinations() {
  return useAsync(listDestinations, []);
}

export function useDestination(id: string | null | undefined) {
  return useAsync(
    (signal) => getDestination(id, signal),
    [id],
    { enabled: Boolean(id) },
  );
}
