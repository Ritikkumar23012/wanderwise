import type { LatLng } from '@/types';

const EARTH_RADIUS_KM = 6371;

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

/** Great-circle distance in kilometres. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Rough road distance from straight-line distance. */
export function roadDistanceKm(a: LatLng, b: LatLng): number {
  return haversineKm(a, b) * 1.22;
}

export function travelMinutes(km: number, kmph = 25): number {
  return Math.max(4, Math.round((km / kmph) * 60));
}

/** Greedy nearest-neighbour ordering, good enough for a day plan. */
export function nearestNeighbour<T extends { coords: LatLng }>(
  items: T[],
  start?: LatLng,
): T[] {
  if (items.length <= 1) return [...items];
  const remaining = [...items];
  const ordered: T[] = [];
  let current = start ?? remaining[0].coords;

  while (remaining.length > 0) {
    let bestIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    remaining.forEach((item, index) => {
      const distance = haversineKm(current, item.coords);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });
    const [next] = remaining.splice(bestIndex, 1);
    ordered.push(next);
    current = next.coords;
  }
  return ordered;
}

export function totalDistanceKm<T extends { coords: LatLng }>(
  items: T[],
  start?: LatLng,
): number {
  if (items.length === 0) return 0;
  let total = 0;
  let current = start ?? items[0].coords;
  items.forEach((item) => {
    total += haversineKm(current, item.coords);
    current = item.coords;
  });
  return Math.round(total * 10) / 10;
}

export function centerOf(points: LatLng[]): LatLng {
  if (points.length === 0) return { lat: 0, lng: 0 };
  const sum = points.reduce(
    (acc, point) => ({ lat: acc.lat + point.lat, lng: acc.lng + point.lng }),
    { lat: 0, lng: 0 },
  );
  return { lat: sum.lat / points.length, lng: sum.lng / points.length };
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}
