import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ATTRIBUTION, config } from './config';
import { cacheStats } from './lib/cache';
import { ProviderError } from './lib/http';
import { reversePlace, searchPlaces } from './providers/nominatim';
import { getRoadRoute } from './providers/osrm';
import { getWeather } from './providers/weather';
import { buildLiveDestination } from './services/destination';
import { buildLivePhotos } from './services/photos';
import { buildLivePlaces } from './services/places';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(HERE, '..', 'dist');

interface Bucket {
  count: number;
  reset: number;
}
const buckets = new Map<string, Bucket>();

function rateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.reset < now) {
    buckets.set(key, { count: 1, reset: now + config.requestWindowMs });
    next();
    return;
  }
  bucket.count += 1;
  if (bucket.count > config.requestLimit) {
    res.setHeader('Retry-After', String(Math.ceil((bucket.reset - now) / 1000)));
    res.status(429).json({
      error: 'Too many requests. Live data is cached, so try again in a minute.',
      code: 'RATE_LIMITED',
    });
    return;
  }
  next();
}

app.use('/api', rateLimit);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'geolocation=(self)');
  const origin = req.headers.origin;
  if (origin && config.allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

function badRequest(res: Response, message: string) {
  res.status(400).json({ error: message, code: 'BAD_REQUEST' });
}

function numberParam(
  req: Request,
  res: Response,
  name: string,
  options: { min?: number; max?: number; fallback?: number } = {},
): number | null {
  const raw = req.query[name];
  if (raw === undefined || raw === '') {
    if (options.fallback !== undefined) return options.fallback;
    badRequest(res, `Missing "${name}" parameter.`);
    return null;
  }
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    badRequest(res, `"${name}" must be a number.`);
    return null;
  }
  if (options.min !== undefined && value < options.min) {
    badRequest(res, `"${name}" must be at least ${options.min}.`);
    return null;
  }
  if (options.max !== undefined && value > options.max) {
    badRequest(res, `"${name}" must be at most ${options.max}.`);
    return null;
  }
  return value;
}

function coords(req: Request, res: Response): { lat: number; lng: number } | null {
  const lat = numberParam(req, res, 'lat', { min: -90, max: 90 });
  const lng = numberParam(req, res, 'lng', { min: -180, max: 180 });
  if (lat === null || lng === null) return null;
  return { lat, lng };
}

function optionalName(req: Request): string | undefined {
  const raw = req.query.name;
  if (typeof raw !== 'string') return undefined;
  const value = raw.trim().slice(0, 120);
  return value || undefined;
}

function cacheHeaders(res: Response, seconds = 300) {
  res.setHeader('Cache-Control', `public, max-age=${seconds}, stale-while-revalidate=${seconds * 3}`);
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

/**
 * Abort provider work only when the client really disconnects. Using
 * `req.on('close')` would fire as soon as the request body is read (Node 16+)
 * and cancel every upstream call before it finishes.
 */
function requestAbort(res: Response): AbortController {
  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) controller.abort();
  });
  return controller;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'wanderwise-live-api',
    time: new Date().toISOString(),
    providers: [
      'OpenStreetMap Nominatim',
      'Overpass API',
      'Wikipedia',
      'Wikimedia Commons',
      'Open-Meteo',
      'OSRM',
    ],
    cache: cacheStats(),
    attribution: ATTRIBUTION,
  });
});

app.get('/api/search', async (req, res, next) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (query.length < 2) return badRequest(res, 'Search for at least two characters.');
  const limit = numberParam(req, res, 'limit', { min: 1, max: 10, fallback: 6 });
  if (limit === null) return;
  const controller = requestAbort(res);
  try {
    const results = await searchPlaces(query, limit, controller.signal);
    cacheHeaders(res, 600);
    res.json({ results, attribution: ATTRIBUTION });
  } catch (error) {
    next(error);
  }
});

app.get('/api/reverse', async (req, res, next) => {
  const point = coords(req, res);
  if (!point) return;
  const controller = requestAbort(res);
  try {
    const place = await reversePlace(point.lat, point.lng, controller.signal);
    cacheHeaders(res, 3600);
    res.json({ place, attribution: ATTRIBUTION });
  } catch (error) {
    next(error);
  }
});

app.get('/api/destination', async (req, res, next) => {
  const point = coords(req, res);
  if (!point) return;
  const controller = requestAbort(res);
  try {
    const payload = await buildLiveDestination({
      ...point,
      name: optionalName(req),
      signal: controller.signal,
    });
    cacheHeaders(res, 900);
    res.json(payload);
  } catch (error) {
    next(error);
  }
});

app.get('/api/places', async (req, res, next) => {
  const point = coords(req, res);
  if (!point) return;
  const name = optionalName(req) ?? 'Pinned destination';
  const destination = {
    id: `lookup-${point.lat.toFixed(2)}-${point.lng.toFixed(2)}`,
    name,
    coords: point,
  } as Parameters<typeof buildLivePlaces>[0]['destination'];
  const controller = requestAbort(res);
  try {
    const payload = await buildLivePlaces({ destination, signal: controller.signal });
    cacheHeaders(res, 900);
    res.json(payload);
  } catch (error) {
    next(error);
  }
});

app.get('/api/photos', async (req, res, next) => {
  const point = coords(req, res);
  if (!point) return;
  const name = optionalName(req) ?? 'Pinned destination';
  const destination = {
    id: `lookup-${point.lat.toFixed(2)}-${point.lng.toFixed(2)}`,
    name,
    coords: point,
  } as Parameters<typeof buildLivePhotos>[0]['destination'];
  const controller = requestAbort(res);
  try {
    const payload = await buildLivePhotos({ destination, signal: controller.signal });
    cacheHeaders(res, 900);
    res.json(payload);
  } catch (error) {
    next(error);
  }
});

app.get('/api/weather', async (req, res, next) => {
  const point = coords(req, res);
  if (!point) return;
  const start = typeof req.query.start === 'string' ? req.query.start : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) {
    return badRequest(res, '"start" must be an ISO date (YYYY-MM-DD).');
  }
  const days = numberParam(req, res, 'days', { min: 1, max: 14, fallback: 3 });
  if (days === null) return;
  const controller = requestAbort(res);
  try {
    const payload = await getWeather(point.lat, point.lng, start, days, controller.signal);
    cacheHeaders(res, 1200);
    res.json(payload);
  } catch (error) {
    next(error);
  }
});

app.get('/api/route', async (req, res, next) => {
  const fromLat = numberParam(req, res, 'fromLat', { min: -90, max: 90 });
  const fromLng = numberParam(req, res, 'fromLng', { min: -180, max: 180 });
  const toLat = numberParam(req, res, 'toLat', { min: -90, max: 90 });
  const toLng = numberParam(req, res, 'toLng', { min: -180, max: 180 });
  if (fromLat === null || fromLng === null || toLat === null || toLng === null) return;
  const controller = requestAbort(res);
  try {
    const route = await getRoadRoute(
      { lat: fromLat, lng: fromLng },
      { lat: toLat, lng: toLng },
      controller.signal,
    );
    cacheHeaders(res, 900);
    res.json(route);
  } catch (error) {
    next(error);
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Unknown API endpoint.', code: 'NOT_FOUND' });
});

if (fs.existsSync(DIST)) {
  app.use(
    express.static(DIST, {
      maxAge: '1h',
      setHeaders(res, filePath) {
        if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
      },
    }),
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(DIST, 'index.html'));
  });
}

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (isAbort(error)) return;
  if (res.headersSent) return;
  const providerError = error instanceof ProviderError ? error : null;
  const message =
    providerError?.message ??
    (error instanceof Error ? error.message : 'Unexpected server error.');
  // eslint-disable-next-line no-console
  console.error('[api]', message);
  res.status(providerError?.status === 404 ? 404 : 502).json({
    error:
      providerError?.status === 404
        ? 'No live data was found for that location. Try a nearby point.'
        : 'A live data provider did not respond. Cached data is used when available.',
    detail: process.env.NODE_ENV === 'production' ? undefined : message,
    code: 'PROVIDER_ERROR',
  });
});

const server = app.listen(config.port, config.host, () => {
  const live = fs.existsSync(DIST) ? ' + built frontend' : '';
  // eslint-disable-next-line no-console
  console.log(
    `WanderWise live API on http://localhost:${config.port}/api${live}\n` +
      'Sources: OpenStreetMap, Wikipedia, Wikimedia Commons, Open-Meteo, OSRM',
  );
});

function shutdown(signal: string) {
  // eslint-disable-next-line no-console
  console.log(`\n${signal} received, closing server.`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

export { app };
