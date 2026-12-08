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

export const app = express();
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
      error: 'Too many live-planning requests. Please wait a moment and try again.',
      code: 'RATE_LIMITED',
    });
    return;
  }
  next();
}

function parseCoordinate(value: unknown, min: number, max: number): number | null {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

function isAbort(error: unknown): boolean {
  return error instanceof Error && (error.name === 'AbortError' || /aborted/i.test(error.message));
}

function stamp(res: Response, status: 'live' | 'cache' | 'estimated' | 'fallback' = 'live') {
  res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=900');
  res.setHeader('x-wanderwise-data', status);
}

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && config.allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.get('/api/health', (_req, res) => {
  stamp(res, 'live');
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

app.get('/api/geocode/search', rateLimit, async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const limit = Math.min(8, Math.max(1, Number(req.query.limit ?? 6) || 6));
    if (q.length < 2) {
      res.json({ results: [], query: q });
      return;
    }
    const results = await searchPlaces(q, limit);
    stamp(res, 'live');
    res.json({ results, query: q, status: 'live', attribution: ATTRIBUTION });
  } catch (error) {
    next(error);
  }
});

app.get('/api/geocode/reverse', rateLimit, async (req, res, next) => {
  try {
    const lat = parseCoordinate(req.query.lat, -90, 90);
    const lng = parseCoordinate(req.query.lng, -180, 180);
    if (lat === null || lng === null) {
      res.status(400).json({ error: 'lat and lng are required.', code: 'BAD_COORDINATES' });
      return;
    }
    const result = await reversePlace(lat, lng);
    stamp(res, 'live');
    res.json({ result, status: 'live', attribution: ATTRIBUTION });
  } catch (error) {
    next(error);
  }
});

app.get('/api/destination', rateLimit, async (req, res, next) => {
  try {
    const lat = parseCoordinate(req.query.lat, -90, 90);
    const lng = parseCoordinate(req.query.lng, -180, 180);
    if (lat === null || lng === null) {
      res.status(400).json({ error: 'lat and lng are required.', code: 'BAD_COORDINATES' });
      return;
    }
    const placeHint = typeof req.query.place === 'string' ? req.query.place : undefined;
    const { destination, meta } = await buildLiveDestination({ lat, lng, name: placeHint });
    const status = meta.source ?? 'live';
    stamp(res, status);
    res.json({ destination, status, attribution: ATTRIBUTION });
  } catch (error) {
    next(error);
  }
});

app.get('/api/places', rateLimit, async (req, res, next) => {
  try {
    const lat = parseCoordinate(req.query.lat, -90, 90);
    const lng = parseCoordinate(req.query.lng, -180, 180);
    const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
    if (lat === null || lng === null || !name) {
      res.status(400).json({ error: 'lat, lng and name are required.', code: 'BAD_REQUEST' });
      return;
    }
    const { destination } = await buildLiveDestination({ lat, lng, name });
    const result = await buildLivePlaces({ destination });
    const status = result.meta.source ?? 'live';
    stamp(res, status);
    res.json({ places: result.places, status, attribution: ATTRIBUTION });
  } catch (error) {
    next(error);
  }
});

app.get('/api/photos', rateLimit, async (req, res, next) => {
  try {
    const lat = parseCoordinate(req.query.lat, -90, 90);
    const lng = parseCoordinate(req.query.lng, -180, 180);
    const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
    if (lat === null || lng === null || !name) {
      res.status(400).json({ error: 'lat, lng and name are required.', code: 'BAD_REQUEST' });
      return;
    }
    const { destination } = await buildLiveDestination({ lat, lng, name });
    const result = await buildLivePhotos({ destination });
    const status = result.meta.source ?? 'live';
    stamp(res, status);
    res.json({ photos: result.photos, status, attribution: ATTRIBUTION });
  } catch (error) {
    next(error);
  }
});

app.get('/api/weather', rateLimit, async (req, res, next) => {
  try {
    const lat = parseCoordinate(req.query.lat, -90, 90);
    const lng = parseCoordinate(req.query.lng, -180, 180);
    const startDate = typeof req.query.startDate === 'string' ? req.query.startDate : '';
    const days = Math.min(14, Math.max(1, Number(req.query.days ?? 5) || 5));
    if (lat === null || lng === null || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      res.status(400).json({ error: 'lat, lng and startDate=YYYY-MM-DD are required.', code: 'BAD_REQUEST' });
      return;
    }
    const result = await getWeather(lat, lng, startDate, days);
    const status = result.meta.source ?? 'live';
    stamp(res, status);
    res.json({ weather: result.days, status, source: result.kind === 'forecast' ? 'open-meteo' : 'open-meteo-climate-estimate', attribution: ATTRIBUTION });
  } catch (error) {
    next(error);
  }
});

app.get('/api/route', rateLimit, async (req, res, next) => {
  try {
    const fromLat = parseCoordinate(req.query.fromLat, -90, 90);
    const fromLng = parseCoordinate(req.query.fromLng, -180, 180);
    const toLat = parseCoordinate(req.query.toLat, -90, 90);
    const toLng = parseCoordinate(req.query.toLng, -180, 180);
    if (fromLat === null || fromLng === null || toLat === null || toLng === null) {
      res.status(400).json({ error: 'fromLat, fromLng, toLat and toLng are required.', code: 'BAD_REQUEST' });
      return;
    }
    const route = await getRoadRoute({ lat: fromLat, lng: fromLng }, { lat: toLat, lng: toLng });
    const status = route.source ?? 'live';
    stamp(res, status);
    res.json({ route, status, attribution: ATTRIBUTION });
  } catch (error) {
    next(error);
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Unknown API endpoint.', code: 'NOT_FOUND' });
});

if (!process.env.VERCEL && fs.existsSync(DIST)) {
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

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun && !process.env.VERCEL) {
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
}
