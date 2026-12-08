import { config } from '../config';
import { cached } from '../lib/cache';
import { fetchJson } from '../lib/http';
import { distanceKm } from '../lib/text';
import type { RoutePayload } from '../types';

interface OsrmResponse {
  code: string;
  routes?: { distance: number; duration: number }[];
}

/**
 * Real driving distance/time from the public OSRM demo server, with a
 * great-circle fallback when the routing service is unavailable.
 */
export async function getRoadRoute(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  signal?: AbortSignal,
): Promise<RoutePayload> {
  const key = `route:${from.lat.toFixed(3)}:${from.lng.toFixed(3)}:${to.lat.toFixed(3)}:${to.lng.toFixed(3)}`;
  return cached(key, config.ttl.route, async () => {
    try {
      const url =
        `https://router.project-osrm.org/route/v1/driving/` +
        `${from.lng},${from.lat};${to.lng},${to.lat}` +
        `?overview=false&alternatives=false&steps=false`;
      const data = await fetchJson<OsrmResponse>(url, {
        provider: 'OSRM',
        signal,
        timeoutMs: 15000,
        retries: 1,
      });
      const route = data.routes?.[0];
      if (data.code === 'Ok' && route) {
        return {
          distanceKm: Math.round(route.distance / 1000),
          durationMinutes: Math.round(route.duration / 60),
          source: 'live' as const,
          updatedAt: new Date().toISOString(),
        };
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
    }

    const straight = distanceKm(from, to);
    return {
      distanceKm: Math.max(1, Math.round(straight * 1.25)),
      durationMinutes: Math.max(20, Math.round((straight * 1.25) / 55 * 60)),
      source: 'estimated' as const,
      updatedAt: new Date().toISOString(),
    };
  });
}
