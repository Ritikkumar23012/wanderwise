import { create } from 'zustand';
import type { SavedTrip, TripSnapshot } from '@/types';
import {
  duplicateSavedTrip,
  loadSavedTrips,
  makeSavedTrip,
  persistSavedTrips,
} from '@/services/tripService';

interface SavedTripsState {
  trips: SavedTrip[];
  hydrated: boolean;
  hydrate: () => void;
  save: (name: string, snapshot: TripSnapshot, existingId?: string | null) => SavedTrip;
  remove: (id: string) => void;
  duplicate: (id: string) => SavedTrip | undefined;
  getById: (id: string) => SavedTrip | undefined;
}

export const useSavedTripsStore = create<SavedTripsState>((set, get) => ({
  trips: [],
  hydrated: false,

  hydrate: () => set({ trips: loadSavedTrips(), hydrated: true }),

  save: (name, snapshot, existingId) => {
    const existing = existingId ? get().trips.find((trip) => trip.id === existingId) : undefined;
    const saved = makeSavedTrip(name, snapshot, existing);
    const trips = existing
      ? get().trips.map((trip) => (trip.id === saved.id ? saved : trip))
      : [saved, ...get().trips];
    persistSavedTrips(trips);
    set({ trips });
    return saved;
  },

  remove: (id) => {
    const trips = get().trips.filter((trip) => trip.id !== id);
    persistSavedTrips(trips);
    set({ trips });
  },

  duplicate: (id) => {
    const original = get().trips.find((trip) => trip.id === id);
    if (!original) return undefined;
    const copy = duplicateSavedTrip(original);
    const trips = [copy, ...get().trips];
    persistSavedTrips(trips);
    set({ trips });
    return copy;
  },

  getById: (id) => get().trips.find((trip) => trip.id === id),
}));
