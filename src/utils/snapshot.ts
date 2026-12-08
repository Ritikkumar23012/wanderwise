import type {
  BudgetItem,
  ItineraryDay,
  PackingItem,
  SelectedTransport,
  Trip,
  TripForm,
  TripSnapshot,
} from '@/types';

export function formFromTrip(trip: Trip): TripForm {
  return {
    origin: trip.origin,
    destinationId: trip.destinationId,
    startDate: trip.startDate,
    endDate: trip.endDate,
    adults: trip.adults,
    children: trip.children,
    style: trip.style,
    interests: trip.interests,
    currency: trip.currency,
    originCoords: trip.originCoords,
    destinationCoords: trip.destinationCoords,
    // Live destinations travel with the form so share links and saved trips
    // can restore without a network round-trip.
    destination: trip.destination,
  };
}

export function buildSnapshot(input: {
  trip: Trip;
  budgetItems: BudgetItem[] | null;
  maxBudget: number;
  selectedTransport: SelectedTransport | null;
  itinerary: ItineraryDay[];
  packing: PackingItem[];
}): TripSnapshot {
  return {
    form: formFromTrip(input.trip),
    budgetItems: input.budgetItems,
    maxBudget: input.maxBudget,
    selectedTransport: input.selectedTransport,
    itinerary: input.itinerary,
    packing: input.packing,
  };
}
