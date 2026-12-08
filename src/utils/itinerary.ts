import type { ItineraryDay, ItineraryStop, LatLng } from '@/types';
import { haversineKm, nearestNeighbour, travelMinutes } from '@/utils/geo';

export function slotToMinutes(slot: string): number {
  const [hours, minutes] = slot.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

export function minutesToSlot(total: number): string {
  const normalized = ((Math.round(total) % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${`${hours}`.padStart(2, '0')}:${`${minutes}`.padStart(2, '0')}`;
}

export function reorder<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/** Recomputes travel time from the previous stop and re-times the day. */
export function recalculateDay(day: ItineraryDay): ItineraryDay {
  let clock = 0;
  const stops = day.stops.map((stop, index) => {
    const previous = index > 0 ? day.stops[index - 1] : null;
    const travel =
      previous && index > 0
        ? travelMinutes(haversineKm(previous.coords, stop.coords), 22)
        : 0;
    if (index === 0) {
      clock = slotToMinutes(stop.timeSlot) || 9 * 60;
      if (stop.kind === 'photo') clock = 6 * 60 + 30;
    } else {
      clock += travel + 20;
    }
    const timeSlot = minutesToSlot(clock);
    clock += stop.durationMinutes;
    return { ...stop, travelMinutesFromPrev: travel, timeSlot };
  });
  return { ...day, stops };
}

/** Nearest-neighbour ordering for a day, then clean retiming. */
export function optimizeDay(day: ItineraryDay, start?: LatLng): ItineraryDay {
  if (day.stops.length <= 2) return recalculateDay(day);
  const ordered = nearestNeighbour(day.stops, start ?? day.stops[0].coords);
  return recalculateDay({ ...day, stops: ordered });
}

export function dayLoadMinutes(day: ItineraryDay): number {
  return day.stops.reduce(
    (sum, stop) => sum + stop.durationMinutes + stop.travelMinutesFromPrev,
    0,
  );
}

export function isDayOverpacked(day: ItineraryDay): boolean {
  return day.stops.length > 4 || dayLoadMinutes(day) > 570;
}

export function removeStopFromDay(day: ItineraryDay, stopId: string): ItineraryDay {
  return recalculateDay({ ...day, stops: day.stops.filter((stop) => stop.id !== stopId) });
}

export function addStopToDay(day: ItineraryDay, stop: ItineraryStop): ItineraryDay {
  return recalculateDay({ ...day, stops: [...day.stops, stop] });
}

export function stopMinutes(stop: ItineraryStop): number {
  return stop.durationMinutes + stop.travelMinutesFromPrev;
}
