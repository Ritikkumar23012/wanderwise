import type {
  Destination,
  Interest,
  ItineraryDay,
  ItineraryStop,
  PhotoSpot,
  Place,
  TripForm,
  WeatherDay,
} from '@/types';
import { respond } from '@/services/api';
import { datesBetween, tripDays } from '@/utils/date';
import { nearestNeighbour } from '@/utils/geo';
import { travelersCount } from '@/utils/budget';
import { recalculateDay } from '@/utils/itinerary';
import { uid } from '@/utils/id';

export interface ItineraryInput {
  form: TripForm;
  destination: Destination;
  places: Place[];
  photoSpots: PhotoSpot[];
  weather: WeatherDay[];
}

const INTEREST_CATEGORIES: Record<Interest, string[]> = {
  nature: ['Nature', 'Beach', 'Viewpoint'],
  history: ['History'],
  food: ['Food'],
  adventure: ['Adventure'],
  spiritual: ['Spiritual'],
  shopping: ['Shopping'],
  photography: ['Photography', 'Viewpoint', 'Beach'],
};

function rankPlaces(places: Place[], interests: Interest[]): Place[] {
  const wanted = new Set(interests.flatMap((interest) => INTEREST_CATEGORIES[interest]));
  return [...places].sort((a, b) => {
    const scoreA =
      a.rating * 12 +
      a.popularity * 0.25 +
      (wanted.has(a.category) ? 26 : 0) -
      a.distanceKm * 0.12;
    const scoreB =
      b.rating * 12 +
      b.popularity * 0.25 +
      (wanted.has(b.category) ? 26 : 0) -
      b.distanceKm * 0.12;
    return scoreB - scoreA;
  });
}

function dayTitle(places: Place[], photo?: PhotoSpot): string {
  const categories = new Set(places.map((place) => place.category));
  if (categories.has('Beach')) return 'Beach day & sunset';
  if (categories.has('Adventure') && categories.has('Nature')) return 'Adventure in the wild';
  if (categories.has('Nature')) return 'Nature & quiet trails';
  if (categories.has('History')) return 'Forts & old quarters';
  if (categories.has('Spiritual')) return 'Temples & quiet corners';
  if (categories.has('Food') || categories.has('Shopping')) return 'Cafes, bazaars & flavours';
  if (photo) return 'Photo walk & local corners';
  return 'Explore & wander';
}

function durationFor(place: Place): number {
  if (place.category === 'Nature' || place.category === 'Beach') return 120;
  if (place.category === 'Adventure') return 150;
  return 90;
}

export function placeStop(place: Place, travelers: number): ItineraryStop {
  return {
    id: uid('stop'),
    refId: place.id,
    kind: 'place',
    name: place.name,
    timeSlot: '09:00',
    durationMinutes: durationFor(place),
    travelMinutesFromPrev: 0,
    cost: Math.round(place.entryFee * travelers),
    notes: place.bestTime ? `Best around ${place.bestTime.toLowerCase()}.` : '',
    coords: place.coords,
    image: place.image,
    category: place.category,
  };
}

export function photoStop(spot: PhotoSpot, travelers: number): ItineraryStop {
  return {
    id: uid('stop'),
    refId: spot.id,
    kind: 'photo',
    name: spot.name,
    timeSlot: '06:30',
    durationMinutes: 60,
    travelMinutesFromPrev: 0,
    cost: Math.round(spot.entryFee * travelers),
    notes: spot.proTip,
    coords: spot.coords,
    image: spot.image,
    category: spot.bestTimeOfDay,
  };
}

/** Builds a geographically sane draft itinerary with one photo stop per day. */
export function buildSuggestedItinerary(input: ItineraryInput): ItineraryDay[] {
  const { form, destination, places, photoSpots, weather } = input;
  const days = tripDays(form);
  const travelers = travelersCount(form);
  const dates = datesBetween(form.startDate, form.endDate);

  const rankedPlaces = rankPlaces(places, form.interests);
  const wantedCount = Math.min(places.length, Math.max(days * 2, 6));
  const orderedPlaces = nearestNeighbour(
    rankedPlaces.slice(0, wantedCount),
    destination.coords,
  );
  const rankedPhotos = [...photoSpots].sort((a, b) => b.rating - a.rating);

  return Array.from({ length: days }).map((_, dayIndex) => {
    const dayPlaces = orderedPlaces.slice(dayIndex * 2, dayIndex * 2 + 2);
    if (dayPlaces.length === 0 && orderedPlaces.length > 0) {
      dayPlaces.push(orderedPlaces[dayIndex % orderedPlaces.length]);
    }
    const photo = rankedPhotos[dayIndex % Math.max(1, rankedPhotos.length)];
    const hasPhoto = Boolean(photo) && dayIndex < Math.max(3, Math.ceil(days / 2));

    const eveningPhoto =
      photo &&
      ['Sunset', 'Blue hour', 'Night'].includes(photo.bestTimeOfDay);

    const stopList: ItineraryStop[] = dayPlaces.map((place) => placeStop(place, travelers));
    if (hasPhoto && photo) {
      const stop = photoStop(photo, travelers);
      if (eveningPhoto) stopList.push(stop);
      else stopList.unshift(stop);
    }

    const day: ItineraryDay = {
      id: uid(`day-${dates[dayIndex]}`),
      date: dates[dayIndex] ?? form.startDate,
      title: dayTitle(dayPlaces, hasPhoto ? photo : undefined),
      weather: weather[dayIndex] ?? null,
      stops: stopList,
    };

    const recalculated = recalculateDay(day);
    if (hasPhoto && photo && eveningPhoto) {
      const last = recalculated.stops[recalculated.stops.length - 1];
      if (last && last.kind === 'photo') {
        last.timeSlot = photo.bestTimeOfDay === 'Night' ? '19:30' : '17:30';
      }
    }
    return recalculated;
  });
}

export async function generateItinerary(
  input: ItineraryInput,
  signal?: AbortSignal,
): Promise<ItineraryDay[]> {
  return respond(buildSuggestedItinerary(input), signal, 520);
}
