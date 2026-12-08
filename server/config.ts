/** Runtime configuration for the WanderWise live-data API. */
export const config = {
  port: Number(process.env.PORT ?? 8787),
  host: process.env.HOST ?? '0.0.0.0',
  /** Identify the app to public APIs; replace the contact when deploying. */
  userAgent:
    process.env.WW_USER_AGENT ??
    'WanderWise/1.1 (open-source travel planner demo; +https://github.com/)',
  nominatimEmail: process.env.NOMINATIM_EMAIL ?? '',
  allowedOrigins: (
    process.env.WW_ALLOWED_ORIGINS ??
    'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  providerTimeoutMs: Number(process.env.WW_PROVIDER_TIMEOUT_MS ?? 20000),
  requestWindowMs: 5 * 60 * 1000,
  requestLimit: Number(process.env.WW_RATE_LIMIT ?? 180),
  ttl: {
    search: 10 * 60 * 1000,
    reverse: 60 * 60 * 1000,
    destination: 30 * 60 * 1000,
    places: 30 * 60 * 1000,
    photos: 45 * 60 * 1000,
    weather: 20 * 60 * 1000,
    route: 15 * 60 * 1000,
    wiki: 60 * 60 * 1000,
  },
} as const;

export const ATTRIBUTION =
  '© OpenStreetMap contributors (ODbL) · Wikipedia (CC BY-SA) · Wikimedia Commons · Open-Meteo (CC BY 4.0)';
