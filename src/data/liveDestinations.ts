import type { Destination, TripSnapshot } from '@/types';

const LIVE_KEY = 'wanderwise-live-destinations-v1';
const memory = new Map<string, Destination>();

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
}

export function isLiveDestination(destination: Destination | null | undefined): boolean {
  return Boolean(
    destination &&
      (destination.live ||
        destination.meta?.source === 'live' ||
        destination.meta?.source === 'estimated'),
  );
}

function persist(): void {
  if (!isBrowser()) return;
  try {
    const entries = [...memory.entries()].slice(-30);
    localStorage.setItem(LIVE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Storage may be full or blocked; the in-memory registry still works.
  }
}

function remember(destination: Destination | null | undefined): void {
  if (!destination?.id) return;
  if (!isLiveDestination(destination)) return;
  memory.set(destination.id, destination);
  persist();
}

function hydrate(): void {
  if (!isBrowser()) return;
  try {
    const raw = localStorage.getItem(LIVE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, Destination>;
    for (const destination of Object.values(parsed)) {
      if (destination?.id && isLiveDestination(destination)) memory.set(destination.id, destination);
    }
  } catch {
    // Ignore malformed cache.
  }
}

hydrate();

/** Store a live destination so synchronous `getDestinationById` lookups keep working. */
export function registerDestination(destination: Destination | null | undefined): void {
  remember(destination);
}

function scanStorage(id: string): Destination | undefined {
  if (!isBrowser()) return undefined;
  const keys = ['wanderwise-trip-v1', 'wanderwise-saved-trips-v1'];
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as {
        state?: { trip?: { destination?: Destination; destinationId?: string } };
      } | SavedTripLike[];
      if (Array.isArray(parsed)) {
        for (const saved of parsed) {
          const destination = saved?.snapshot?.form?.destination;
          if (destination?.id === id) {
            remember(destination);
            return destination;
          }
        }
      } else {
        const trip = parsed?.state?.trip;
        if (trip?.destination?.id === id) {
          remember(trip.destination);
          return trip.destination;
        }
      }
    } catch {
      // Try the next storage key.
    }
  }
  return undefined;
}

interface SavedTripLike {
  snapshot?: TripSnapshot;
}

export function getRegisteredDestination(
  id: string | null | undefined,
): Destination | undefined {
  if (!id) return undefined;
  const found = memory.get(id);
  if (found) return found;
  return scanStorage(id);
}
