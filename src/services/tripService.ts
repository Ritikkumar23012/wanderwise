import { getDestinationById } from '@/data';
import type { PackingItem, SavedTrip, TripSnapshot } from '@/types';
import { buildPackingList } from '@/utils/packing';
import { uid } from '@/utils/id';
import { totalFromItems } from '@/utils/budget';

const STORAGE_KEY = 'wanderwise-saved-trips-v1';

export function loadSavedTrips(): SavedTrip[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedTrip[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((trip) => Boolean(trip?.snapshot?.form));
  } catch {
    return [];
  }
}

export function persistSavedTrips(trips: SavedTrip[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
  } catch {
    // Storage can be full or blocked. The UI still works for the session.
  }
}

export function makeSavedTrip(
  name: string,
  snapshot: TripSnapshot,
  existing?: SavedTrip,
): SavedTrip {
  const now = new Date().toISOString();
  return {
    id: existing?.id ?? uid('trip'),
    name: name.trim() || 'Untitled trip',
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    snapshot,
    totalCost: snapshot.budgetItems ? totalFromItems(snapshot.budgetItems) : 0,
  };
}

export function duplicateSavedTrip(trip: SavedTrip): SavedTrip {
  const now = new Date().toISOString();
  return {
    ...trip,
    id: uid('trip'),
    name: `${trip.name} (copy)`,
    createdAt: now,
    updatedAt: now,
    snapshot: JSON.parse(JSON.stringify(trip.snapshot)) as TripSnapshot,
  };
}

export function snapshotDestinationName(snapshot: TripSnapshot): string {
  return getDestinationById(snapshot.form.destinationId)?.name ?? 'Your trip';
}

export function buildPackingForSnapshot(snapshot: TripSnapshot): PackingItem[] {
  if (snapshot.packing.length > 0) return snapshot.packing;
  const destination = getDestinationById(snapshot.form.destinationId);
  return destination ? buildPackingList(destination) : [];
}
