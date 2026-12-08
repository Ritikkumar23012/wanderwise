import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { getDestinationById } from '@/data';
import { registerDestination } from '@/data/liveDestinations';
import type {
  BudgetItem,
  ItineraryDay,
  ItineraryStop,
  PackingItem,
  SelectedTransport,
  Trip,
  TripForm,
  TripSnapshot,
} from '@/types';
import { addDaysISO, todayISO } from '@/utils/date';
import { reorder as reorderArray, recalculateDay, optimizeDay as optimizeDayUtil } from '@/utils/itinerary';
import { updateItem } from '@/utils/budget';
import { buildPackingList } from '@/utils/packing';
import { formFromTrip } from '@/utils/snapshot';
import { uid } from '@/utils/id';

export function defaultTripForm(): TripForm {
  const startDate = addDaysISO(todayISO(), 21);
  return {
    origin: 'Delhi',
    destinationId: null,
    startDate,
    endDate: addDaysISO(startDate, 2),
    adults: 2,
    children: 0,
    style: 'standard',
    interests: ['history', 'food', 'photography'],
    currency: 'INR',
  };
}

export function makeTrip(form: TripForm): Trip {
  return {
    ...form,
    id: uid('active-trip'),
    createdAt: new Date().toISOString(),
  };
}

interface TripState {
  draft: TripForm;
  trip: Trip | null;
  budgetItems: BudgetItem[] | null;
  maxBudget: number;
  selectedTransport: SelectedTransport | null;
  itinerary: ItineraryDay[];
  itineraryInitialized: boolean;
  packing: PackingItem[];
  activeSavedTripId: string | null;

  setDraft: (patch: Partial<TripForm>) => void;
  setInterests: (interests: TripForm['interests']) => void;
  startTrip: (trip: Trip) => void;
  clearTrip: () => void;
  setBudgetItems: (items: BudgetItem[] | null) => void;
  updateBudgetItem: (id: string, patch: Partial<Pick<BudgetItem, 'rate' | 'quantity' | 'label'>>) => void;
  setMaxBudget: (value: number) => void;
  setSelectedTransport: (selected: SelectedTransport | null) => void;
  setItinerary: (days: ItineraryDay[]) => void;
  markItineraryInitialized: () => void;
  reorderStops: (dayId: string, from: number, to: number) => void;
  removeStop: (dayId: string, stopId: string) => void;
  addStop: (dayId: string, stop: ItineraryStop) => void;
  optimizeDay: (dayId: string) => void;
  setPacking: (items: PackingItem[]) => void;
  togglePacking: (id: string) => void;
  addPackingItem: (label: string) => void;
  resetPacking: () => void;
  loadSnapshot: (snapshot: TripSnapshot, savedTripId?: string | null) => void;
  setActiveSavedTripId: (id: string | null) => void;
}

export const useTripStore = create<TripState>()(
  persist(
    (set, get) => ({
      draft: defaultTripForm(),
      trip: null,
      budgetItems: null,
      maxBudget: 0,
      selectedTransport: null,
      itinerary: [],
      itineraryInitialized: false,
      packing: [],
      activeSavedTripId: null,

      setDraft: (patch) =>
        set((state) => ({ draft: { ...state.draft, ...patch } })),

      setInterests: (interests) =>
        set((state) => ({ draft: { ...state.draft, interests } })),

      startTrip: (trip) => {
        if (trip.destination) registerDestination(trip.destination);
        const destination = getDestinationById(trip.destinationId) ?? trip.destination;
        set({
          trip,
          draft: formFromTrip(trip),
          budgetItems: null,
          maxBudget: 0,
          selectedTransport: null,
          itinerary: [],
          itineraryInitialized: false,
          packing: destination ? buildPackingList(destination) : [],
          activeSavedTripId: null,
        });
      },

      clearTrip: () =>
        set({
          trip: null,
          budgetItems: null,
          maxBudget: 0,
          selectedTransport: null,
          itinerary: [],
          itineraryInitialized: false,
          packing: [],
          activeSavedTripId: null,
        }),

      setBudgetItems: (items) => set({ budgetItems: items }),

      updateBudgetItem: (id, patch) =>
        set((state) => ({
          budgetItems: state.budgetItems ? updateItem(state.budgetItems, id, patch) : state.budgetItems,
        })),

      setMaxBudget: (value) => set({ maxBudget: Math.max(0, Math.round(value)) }),

      setSelectedTransport: (selected) => set({ selectedTransport: selected }),

      setItinerary: (days) => set({ itinerary: days }),

      markItineraryInitialized: () => set({ itineraryInitialized: true }),

      reorderStops: (dayId, from, to) =>
        set((state) => ({
          itinerary: state.itinerary.map((day) =>
            day.id === dayId
              ? recalculateDay({ ...day, stops: reorderArray(day.stops, from, to) })
              : day,
          ),
        })),

      removeStop: (dayId, stopId) =>
        set((state) => ({
          itinerary: state.itinerary.map((day) =>
            day.id === dayId
              ? recalculateDay({
                  ...day,
                  stops: day.stops.filter((stop) => stop.id !== stopId),
                })
              : day,
          ),
        })),

      addStop: (dayId, stop) =>
        set((state) => ({
          itinerary: state.itinerary.map((day) =>
            day.id === dayId
              ? recalculateDay({ ...day, stops: [...day.stops, stop] })
              : day,
          ),
        })),

      optimizeDay: (dayId) =>
        set((state) => ({
          itinerary: state.itinerary.map((day) =>
            day.id === dayId ? optimizeDayUtil(day) : day,
          ),
        })),

      setPacking: (items) => set({ packing: items }),

      togglePacking: (id) =>
        set((state) => ({
          packing: state.packing.map((item) =>
            item.id === id ? { ...item, checked: !item.checked } : item,
          ),
        })),

      addPackingItem: (label) => {
        const trimmed = label.trim();
        if (!trimmed) return;
        set((state) => ({
          packing: [
            ...state.packing,
            {
              id: uid('pack'),
              label: trimmed,
              category: 'Added by you',
              checked: false,
            },
          ],
        }));
      },

      resetPacking: () => {
        const destination = getDestinationById(get().trip?.destinationId);
        set({ packing: destination ? buildPackingList(destination) : [] });
      },

      loadSnapshot: (snapshot, savedTripId = null) => {
        if (snapshot.form.destination) registerDestination(snapshot.form.destination);
        const destination = getDestinationById(snapshot.form.destinationId) ?? snapshot.form.destination;
        set({
          draft: snapshot.form,
          trip: {
            ...snapshot.form,
            id: savedTripId ? `saved-${savedTripId}` : uid('shared-trip'),
            createdAt: new Date().toISOString(),
          },
          budgetItems: snapshot.budgetItems,
          maxBudget: snapshot.maxBudget ?? 0,
          selectedTransport: snapshot.selectedTransport,
          itinerary: snapshot.itinerary,
          itineraryInitialized: snapshot.itinerary.length > 0,
          packing:
            snapshot.packing.length > 0
              ? snapshot.packing
              : destination
                ? buildPackingList(destination)
                : [],
          activeSavedTripId: savedTripId,
        });
      },

      setActiveSavedTripId: (id) => set({ activeSavedTripId: id }),
    }),
    {
      name: 'wanderwise-trip-v1',
      version: 1,
      partialize: (state) => ({
        draft: state.draft,
        trip: state.trip,
        budgetItems: state.budgetItems,
        maxBudget: state.maxBudget,
        selectedTransport: state.selectedTransport,
        itinerary: state.itinerary,
        itineraryInitialized: state.itineraryInitialized,
        packing: state.packing,
        activeSavedTripId: state.activeSavedTripId,
      }),
    },
  ),
);
