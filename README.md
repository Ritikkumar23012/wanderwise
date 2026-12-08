# WanderWise

WanderWise is a responsive trip-planning app that takes you from “where should I go?” to a shareable plan in six screens: **transport → budget → nearby places → photo spots → itinerary → summary**. Pick a point on the map — or use your current location — and an Express backend builds the trip from genuine, keyless public data: OpenStreetMap, Wikivoyage, Wikipedia, Wikimedia Commons, Open-Meteo and OSRM. An **Explore India** atlas lets you browse all 36 states and union territories, see handpicked places and start a live trip from any state’s gateway city. A curated catalogue for eight destinations — Jaipur, Goa, Manali, Udaipur, Varanasi, Leh, Munnar and Hampi — remains as the offline fallback.

![WanderWise](https://picsum.photos/seed/wanderwise-cover/1200/500)

## Highlights

- **Map-first planning** — search a place, use your location or tap the map; reverse geocoding names the pin and the backend assembles a full destination from that exact coordinate.
- **Explore India atlas** — an interactive Leaflet map of all 36 states and union territories, built from public-domain Natural Earth boundaries. Select a state (by tapping the map or the searchable atlas list) to see its best places, best season and gateway city, then turn that gateway into a live trip.
- **Live real-world data** — nearby places from Wikivoyage/Overpass, photo spots and credits from Wikimedia Commons, a 14-day forecast (or measured climate estimate) from Open-Meteo, and real road distance from OSRM.
- **Transport comparison** with a recommended option, pros/cons, live per-person prices, and expandable, step-by-step directions for going, return and local travel.
- **Live budget calculator** with editable rates, instant totals, donut and bar charts, max-budget warnings, savings tips, and PDF/PNG export.
- **Nearby places** with distance, category, fee and family filters plus an OpenStreetMap view that follows the filters.
- **Photo spots** with golden-hour timing, crowd levels, tripod/drone rules and a filterable map.
- **Drag-and-drop itinerary** with automatic travel times, day-level optimisation and keyboard move buttons.
- **Weather-aware packing checklist** generated from the destination and travel month.
- **Trip summary** with save, edit, duplicate, print and shareable links.
- **Mobile-first UI** (tested from 360 px to 1440 px), bottom navigation on phones, top navigation on desktop, light/dark themes.
- **Accessibility**: WCAG AA contrast, visible focus rings, skip link, semantic headings, reduced-motion support. Lighthouse: **100 accessibility / 100 best practices / 100 SEO** on the main routes.
- **Polished states**: skeletons while loading, empty states, retryable errors and toast notifications.

## Tech stack

| Area | Choice |
| --- | --- |
| UI | React 18 + TypeScript + Vite 5 |
| Styling | Tailwind CSS 3 |
| Routing | React Router 6 |
| State | Zustand with `localStorage` persistence |
| Charts | Recharts 2 |
| Maps | Leaflet + React Leaflet, OpenStreetMap tiles |
| Icons / motion | Lucide React, Framer Motion |
| Export | html2canvas + jsPDF |
| Backend | Node 20 + Express 4 + `tsx` |
| Live data | Nominatim/Photon, Overpass, Wikivoyage, Wikipedia, Wikimedia Commons, Open-Meteo, OSRM |
| Tests | Vitest |

## Quick start

Requirements: **Node.js 18.18+** (20 LTS recommended) and npm.

```bash
cd wanderwise
npm install
cp .env.example .env   # optional; all backend values have defaults
npm run dev
```

`npm run dev` starts both processes:

- **Web** — Vite with HMR on <http://localhost:5173>, proxying `/api` to the backend.
- **Live API** — Express on <http://localhost:8787/api>.

Open <http://localhost:5173>. The planner starts with sensible defaults (Delhi, two travellers, a trip about three weeks out). Type a destination and pick a suggestion, or choose **Pick destination on the map**. Use **Pin starting point** too so transport uses the real OSRM road distance. Your in-progress trip survives a refresh.

For a single-process production run:

```bash
npm run build     # type-checks both TS projects and writes dist/
npm start         # Express serves /api and the built SPA on :8787
```

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Web + API together (`concurrently`), HMR on 5173 and API on 8787 |
| `npm run dev:web` | Vite only (expects an API on 8787) |
| `npm run dev:api` | `tsx watch` for the Express API |
| `npm run server` | Start the API once, without watching |
| `npm run build` | Type-check client + server, then build to `dist/` |
| `npm start` | Serve `dist/` and `/api` from Express |
| `npm run preview` | Preview the Vite production build |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Watch mode |

### First live pick

1. On the home screen choose **Pick destination on the map**.
2. Search “Jaipur”, press a result, or tap the map / **Use my location**.
3. The pin is reverse-geocoded, then the API assembles the destination (name, state, description, highlights, gallery, cost estimates, transport hubs).
4. Optionally pin the starting city; submit and the transport, budget, places, photos and weather screens load from live sources.

The pick is stored with the trip so every later screen can resolve it synchronously, even after a reload or when opened from a saved trip or a share link.

## Routes

| Route | Screen |
| --- | --- |
| `/` | Trip planner, destination autocomplete and popular destinations |
| `/explore` | India atlas — state boundaries, state guides and gateway-city planning |
| `/trip/transport` | Compare flights, trains, buses, cars and bikes; local transport |
| `/trip/budget` | Live budget, charts, savings tips, max-budget warning, export |
| `/trip/places` | Nearby places with filters and map |
| `/trip/photos` | Photo-spot gallery with filters, details modal and map |
| `/trip/itinerary` | Drag-and-drop day plan, weather and packing checklist |
| `/trip/summary` | Full plan with save, duplicate, print, share and PDF |
| `/saved` | Saved trips library (open, duplicate, share, delete) |
| `/shared?trip=…` | Restores a shared trip snapshot and redirects to its summary |
| `*` | Friendly 404 |

`/trip` redirects to `/trip/transport`. The trip screens share a sticky step navigation and require a trip in the store; without one, they show a “No trip planned yet” screen that links back to the planner.

## Project structure

```text
wanderwise/
├─ public/                    favicon, robots.txt
├─ server/
│  ├─ index.ts               Express routes, validation, rate limit, SPA hosting
│  ├─ config.ts              ports, timeouts, cache TTLs, origins, attribution
│  ├─ lib/                   cache (stale-on-error), fetch with retries, text utils
│  ├─ providers/             Nominatim/Photon, Overpass, Wikivoyage, Wikipedia,
│  │                         Wikimedia Commons, Open-Meteo, OSRM
│  └─ services/              destination / places / photos assembly
├─ src/
│  ├─ components/
│  │  ├─ ui/                 Button, Card, Input, Slider, Modal, Tabs, states, …
│  │  ├─ layout/             AppShell, TopNav, BottomNav, TripLayout, …
│  │  ├─ trip/               planner form, autocomplete, destination cards
│  │  ├─ transport/          option cards, step list, local transport
│  │  ├─ budget/             line items, charts, savings tips
│  │  ├─ places/  photos/    place and photo cards
│  │  ├─ itinerary/          day cards, weather strip, packing checklist
│  │  ├─ explore/            India state map (Leaflet choropleth)
│  │  └─ map/                Leaflet MapView + MapPicker dialog
│  ├─ pages/                 one component per route
│  ├─ services/              typed data layer, live API client, fallbacks
│  ├─ store/                 Zustand stores (trip, saved trips, theme, toasts)
│  ├─ hooks/                 async data, theme, currency, media queries
│  ├─ utils/                 budget maths, dates, geo, export, share, packing
│  ├─ data/                  curated JSON, India atlas, live-destination registry
│  └─ types/                 shared domain types
├─ .env.example
├─ tailwind.config.js
├─ tsconfig.server.json
└─ vite.config.ts
```

## Data sources: live vs curated

### Live (default when the API is running)

| Data | Source | What you see |
| --- | --- | --- |
| Search / reverse geocode | OpenStreetMap **Nominatim**, Photon fallback | Place names, state, country, coordinates |
| Destination | Nominatim + **Wikivoyage** + **Wikipedia** + Commons | Name, description, highlights, tagline, gallery, cost estimates, hubs |
| Nearby places | **Wikivoyage** listings first, **Overpass** for gaps, Wikipedia fallback | Ranked attractions, categories, descriptions, hours/prices, images |
| Photo spots | Wikivoyage listing images + **Wikimedia Commons** geosearch + Wikipedia | Photos with real credits, time-of-day, crowd and tripod guidance |
| Weather | **Open-Meteo** | 14-day forecast, or measured climate normals beyond the horizon |
| Road distance | **OSRM** demo server | Real kilometres/minutes used by transport and budget |

Providers are called server-side only, with `User-Agent`, timeouts and retries. Responses are cached (search 10 min, reverse 1 h, destination/places 30 min, photos 45 min, weather 20 min, route 15 min). Expired entries are served if a provider fails, so a flaky upstream does not blank the screen.

### Curated fallback

- **8 destinations**: Jaipur, Goa, Manali, Udaipur, Varanasi, Leh, Munnar and Hampi, each with stays/food/activity rates by travel style, highlights, a photo gallery, weather patterns and packing extras.
- **20 origin cities** used for distance and route generation.
- **72 nearby places** — 9 per destination (≥ 6 required).
- **48 photo spots** — 6 per destination (≥ 4 required).
- **India atlas**: 36 states and union territories, 179 handpicked places and 8 links into curated destination guides.
- **Transport**: 5 modes (flight, train, bus, car, bike), return legs, hub/last-mile info and local transport.
- **Weather**: month-aware patterns used when the live API is unavailable.
- **Packing**: destination-aware base lists plus custom items.

The atlas uses `src/data/india-states.geojson`, a simplified, 60 KB extract of Natural Earth 50m admin-1 boundaries filtered to India (`adm0_a3 === 'IND'`). It is lazy-loaded only on `/explore`, so it does not affect the initial planner bundle. State names, capitals, gateway cities, seasons and place picks are curated in `src/data/indiaStates.json`; Natural Earth’s own region labels are not used for that editorial data. Boundaries are indicative, not legal.

Curated images use `picsum.photos` seeds through `img()`; the helper passes absolute URLs through unchanged, which is how live Wikimedia images flow through the same components. When a map pick cannot reach the API, the client builds an **estimated** destination from the reverse-geocode result and labels it as such, so the planner still works offline.

### Live API endpoints

| Endpoint | Query | Purpose |
| --- | --- | --- |
| `GET /api/health` | — | Provider list, cache stats, attribution |
| `GET /api/search` | `q`, `limit` | Place autocomplete (min. 2 characters) |
| `GET /api/reverse` | `lat`, `lng` | Name a map pin |
| `GET /api/destination` | `lat`, `lng`, `name?` | Full `Destination` from a point |
| `GET /api/places` | `lat`, `lng`, `name?` | Nearby `Place[]` + provenance |
| `GET /api/photos` | `lat`, `lng`, `name?` | `PhotoSpot[]` with credits |
| `GET /api/weather` | `lat`, `lng`, `start=YYYY-MM-DD`, `days` | `WeatherDay[]` |
| `GET /api/route` | `fromLat`, `fromLng`, `toLat`, `toLng` | Road distance, duration, source |

All successful payloads include `meta: { source, updatedAt, providers, attribution }` where relevant. Errors return `{ error, code }` with a 4xx for bad input and 502 for an upstream failure.

### Provider conditions to respect

- **Nominatim** asks for one request per second and a real contact in the user agent. `WW_USER_AGENT` and `NOMINATIM_EMAIL` are available for this; the server throttles geocoding to 1.1 s. Do not run this demo at scale against the public instance.
- **Overpass** public mirrors are frequently saturated. Wikivoyage is the primary places source and Overpass is a best-effort supplement; the app never depends on it for a screen to render.
- **Wikimedia** content is CC BY-SA / per-file licensed. Photo cards show the artist and licence, and the API returns an attribution string. Keep those credits visible if you fork the UI.
- **Open-Meteo** is free for non-commercial use with a daily request budget; cache responses and attribute the source.
- **OSRM**'s public demo server has no SLA. Self-host OSRM or use GraphHopper/Valhalla/Mapbox for production routing.
- **OpenStreetMap** data is © OpenStreetMap contributors, ODbL. The map, search and POI results must keep attribution.
- **Natural Earth** boundaries are public domain and used for the India atlas. They are simplified and indicative; do not treat them as an authoritative political map.

## How the two-minute path works

1. Planner validates origin, destination, future dates and at least one adult.
2. Transport loads a plan and highlights the recommended option per travel style.
3. Budget seeds line items from the destination rates and chosen transport; every slider recomputes totals, charts and tips.
4. Places and photos filter instantly; both maps follow the visible results.
5. The itinerary auto-generates a draft from interests, weather and POIs; it can be dragged, added to, optimised or regenerated.
6. Summary saves the whole snapshot (budget edits, transport choice, itinerary, packing) to `localStorage`, or encodes it into a share URL.

## Architecture

```text
Browser (React, Zustand)
  │  liveGet('/destination' | '/places' | ...)
  ▼
Vite dev proxy  ──►  Express API (:8787)
                       │ rate limit + validation + cache
                       ├─ Nominatim / Photon      search + reverse
                       ├─ Wikivoyage              guide listings + images
                       ├─ Wikipedia               profiles + nearby pages
                       ├─ Wikimedia Commons       geotagged photos + credits
                       ├─ Overpass                extra POIs (best effort)
                       ├─ Open-Meteo              forecast / climate normal
                       └─ OSRM                    road distance + duration
```

The browser never calls a provider directly. `src/services/liveApi.ts` is the only network client; each domain service tries live data first and falls back to the curated catalogue or an estimate. Server responses are mapped straight onto the existing client types, so pages and components did not need a second data model.

Live destinations are cached twice:

1. In the API's in-memory cache, keyed by rounded coordinates/name.
2. In `src/data/liveDestinations.ts`, a client registry backed by `localStorage`, so synchronous calls such as `getDestinationById(trip.destinationId)` keep working after reload. Saved trips and shared snapshots carry the full `Destination` in `TripForm.destination`; the registry also scans those stores as a recovery path.

### Client mock/live API

Pages never import JSON directly. They call `src/services/*` through hooks such as `useDestinations`, `useTransport`, `usePlaces`, `usePhotoSpots` and `useWeather`. Hooks track `loading`, `error`, `data` and expose `reload`, so network failures land in the UI's error states.

`src/services/api.ts` wraps curated responses:

```ts
export function respond<T>(value: T, signal?: AbortSignal, delay = 300): Promise<T>;
```

It adds a small latency (260–420 ms), rejects with an `AbortError` when the signal aborts, and lets components show skeletons without extra work. Pure helpers such as `filterPlaces`, `buildSuggestedItinerary` and `calculateBudget` are exported separately for tests and reuse.

### Service map

| File | Responsibility | Replace when you need… |
| --- | --- | --- |
| `destinationService.ts` | Curated destinations + `getLiveDestination()` | a CMS or Places autocomplete |
| `liveApi.ts` | Typed `/api` client with timeout/abort errors | a different backend base URL |
| `geoService.ts` | Browser geolocation + live search/reverse | another geocoder |
| `liveFallback.ts` | Estimated destination when the API is down | nothing (safety net) |
| `transportService.ts` | Going/return options, steps, live OSRM distance | flights, trains, buses, cabs |
| `budgetService.ts` | Suggested line items, style comparison, savings tips | real pricing |
| `placesService.ts` | Live POIs + filters, curated fallback | Google/Foursquare/Tripadvisor |
| `photoSpotsService.ts` | Live photo spots + filters, curated fallback | curated or POI data |
| `weatherService.ts` | Live Open-Meteo forecast, curated fallback | OpenWeather |
| `itineraryService.ts` | Draft generation, stop builders | routing/LLM planners |
| `tripService.ts` | Saved-trip persistence helpers | a user account/backend |
| `api.ts` | Curated latency/abort wrapper | remove or reuse |

**Keep the exported function signatures and return the existing types.** Components and tests then continue to work unchanged.

## Replacing providers or adding keyed APIs

The repository now includes a working keyless backend, so this section doubles as a migration guide. Swap one provider inside `server/providers/*` and keep the service response shape; the client fallbacks and types continue to work. If you move to a keyed provider, keep the key server-side as described below.

### 0. Keep secrets off the client

Anything prefixed with `VITE_` is embedded in the browser bundle and is public. For keyed providers, add a tiny server (Vercel/Netlify function, Cloudflare Worker or Express) that holds the key and exposes your own endpoints. Point the services at `/api/...` and keep provider keys server-side. Also respect each provider's caching, attribution and display requirements.

```ts
// src/services/http.ts — small real fetch helper
export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return (await response.json()) as T;
}
```

Then let hooks surface failures as `ErrorState` with a working **Try again** button.

### 1. Destinations and autocomplete

Replace the JSON lookup in `destinationService.ts` with your CMS, or geocode on the server:

- **Geoapify / MapTiler / Google Places Autocomplete** for city suggestions.
- Cache the popular list at build time; it changes rarely.
- Map provider fields into `Destination` (`id`, `name`, `state`, `country`, `coords`, `heroImage`, rate cards).

```ts
export async function searchDestinations(query: string, signal?: AbortSignal) {
  const data = await getJson<{ features: Array<{ properties: any; geometry: any }> }>(
    `/api/places/autocomplete?q=${encodeURIComponent(query)}`,
    signal,
  );
  return data.features.map(toDestination);
}
```

If destination IDs are no longer stable slugs, keep a stable `id` (provider place ID) — saved trips and share links reference it.

### 2. Flights, trains and buses

`getTransportPlan(input, signal)` must return a `TransportPlan` with `going`, `returning`, `hubs` and `local`. Each `TransportOption` needs an `id`, `mode`, `label`, `distanceKm`, `durationMinutes`, `priceMin`/`priceMax`, `pricing` (`perPerson` or `perVehicle`), `comfort` (1–5), `frequency`, `pros`, `cons`, `bestFor`, `steps`, and `score`/`recommended` flags. `steps` is what powers the expandable directions, so every option must include realistic `RouteStep`s (walk → metro → flight → cab, etc.).

Provider options:

- **Flights**: Amadeus Self-Service, Duffel, Kiwi/Tequila, Skyscanner (partner). Search both legs and convert layovers into steps.
- **Trains (India)**: IRCTC via a licensed partner, RailYatri or an authorised RapidAPI provider. Respect booking-window rules; return “no direct train” with a connection instead of failing.
- **Buses**: RedBus/Abhibus partner APIs, or operator GTFS/NeTEx feeds.
- **Cars/bikes**: your own fleet or a rental partner; use `pricing: 'perVehicle'` for whole-vehicle quotes.

Example adapter shape:

```ts
export async function getTransportPlan(input, signal) {
  const [going, returning] = await Promise.all([
    getJson<ApiOffer[]>(`/api/transport?from=${input.origin}&to=${input.destination.id}&dir=out`, signal),
    getJson<ApiOffer[]>(`/api/transport?from=${input.destination.id}&to=${input.origin}&dir=back`, signal),
  ]);
  return {
    origin: input.origin,
    destination: input.destination,
    originKnown: true,
    distanceKm: going[0]?.distanceKm ?? 0,
    going: going.map(toTransportOption),
    returning: returning.map(toTransportOption),
    recommendedGoingId: pickRecommended(going, input.style),
    recommendedReturnId: pickRecommended(returning, input.style),
    hubs: await getHubs(input.destination, signal),
    local: await getLocalTransport(input.destination, signal),
  };
}
```

Keep `priceMin`/`priceMax` in **INR**; the UI converts them with the currency selector. Store quote timestamps and show “prices refresh at booking” if fares are cached. Never invent step-by-step directions for a real ticket — derive them from the itinerary/segments you receive.

### 3. Maps and geocoding

`MapView` already uses Leaflet with OpenStreetMap tiles and attribution. To switch providers, change the `TileLayer` URL and attribution in `src/components/map/MapView.tsx`:

```tsx
<TileLayer
  attribution='&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a>'
  url={`https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/{z}/{x}/{y}?access_token=${token}`}
/>
```

For production traffic, use a commercial tile host (Mapbox, MapTiler, Stadia, Thunderforest) or self-host. Keep the OSM attribution requirement. Map coordinates come from places/photos, so once those services return real lat/lng the map follows automatically.

### 4. Nearby places

Replace `listPlaces(destinationId, filters, signal)` with a server endpoint around Google Places Nearby/Text Search, Foursquare Places, Tripadvisor or your own catalogue. Filter server-side where possible, but the client-side `filterPlaces` helper can stay for instant UI filtering of a cached page.

Map provider results into `Place`:

- `category` must be one of `History | Nature | Food | Adventure | Spiritual | Shopping | Photography | Beach | Viewpoint`.
- `distanceKm` and `travelTimeMinutes` from destination coords; use a routing provider for accurate travel time (see below).
- `entryFee` in INR (`0` for free), `rating` on a 0–5 scale, `popularity` as a sortable score.
- `image` can be an absolute URL; `img()` leaves it untouched.

Recommended pattern: fetch a 20–50 km page once per destination, cache it for 15–60 minutes, and let the existing filters work instantly. If you support more cities, also add them to `data/cities.json` so the planner can start from them.

### 5. Photo spots

`listPhotoSpots(destinationId, filters, signal)` can reuse a POI provider plus a curated editorial layer for the fields users actually plan around: `bestTimeOfDay`, `bestSeason`, `crowdLevel`, `tripodAllowed`, `droneAllowed`, `proTip`, `instagramFavorite`, `hiddenGem` and `genres`.

- Seed photo spots from your own list or Foursquare/Google for viewpoints and landmarks.
- Derive sunrise/sunset and golden-hour windows from the destination's lat/lng and trip dates (Sunrise-Sunset API, or a local solar calculation) instead of hard-coding them.
- Use licensed imagery: Unsplash/Pexels APIs, your own CDN, or provider photos that permit display. Cache and attribute per licence.
- Keep the distinction between **place** and **photo spot** even if both come from the same provider; the itinerary and filters depend on `kind`.

### 6. Weather and packing

`getForecast(destinationId, startDate, days, signal)` returns `WeatherDay[]` with `date`, `condition`, `label`, `highC`, `lowC` and `precipitationChance`. The current mock uses month patterns; a real implementation can use:

- **Open-Meteo** (no key, generous limits) for 16-day forecasts and historical climate normals.
- **OpenWeather One Call** or **WeatherAPI** if you need more detail.
- Climate averages for dates beyond the forecast horizon, clearly labelled as typical rather than promised.

```ts
export async function getForecast(destinationId, startDate, days, signal) {
  const destination = await getDestination(destinationId, signal);
  const url =
    `/api/weather?lat=${destination.coords.lat}&lng=${destination.coords.lng}` +
    `&start=${startDate}&days=${days}`;
  const data = await getJson<OpenMeteoResponse>(url, signal);
  return data.daily.time.map((date, index) =>
    toWeatherDay({
      date,
      code: data.daily.weather_code[index],
      high: data.daily.temperature_2m_max[index],
      low: data.daily.temperature_2m_min[index],
      precipitationChance: data.daily.precipitation_probability_max[index],
    }),
  );
}
```

`buildPackingList` reads destination/month/weather signals. If you add activities (trek, beach, temple), feed them in to improve the list.

### 7. Routing and itinerary travel times

The demo estimates travel time from distance. For production, replace the distance heuristic in `itineraryService.ts` (and the travel-time field on places) with a routing call:

- **OSRM** (self-host or demo server), **GraphHopper**, **Valhalla** or **Mapbox Directions**.
- Batch stops into a trip matrix and reuse it for both the itinerary and the “optimise order” action.
- Keep `travelMinutesFromPrev` populated on every `ItineraryStop`; the timeline and “packed day” warning depend on it.

If you move itinerary generation server-side, return the same `ItineraryDay[]`/`ItineraryStop[]` shapes and keep local drag/reorder logic as-is.

### 8. Budget and real pricing

`createBudgetItems` builds editable line items from destination rates, traveller counts and the selected transport. The maths lives in `src/utils/budget.ts` and is unit-tested.

To use live pricing:

- Feed real transport quotes into the transport line item; keep `pricing` and `quantity` consistent.
- Keep all persisted rates in **INR**; the currency selector is display-only, so a user switching to USD must not rewrite saved data.
- Keep the 10% buffer as a visible line item so the total still matches the summary.
- Treat taxes/fees as separate line items if you need them itemised.
- Add a “quote valid until” note if fares are time-sensitive.

The current rule is one room per traveller for a conservative demo estimate. A real hotel API should return occupancy-based room counts instead.

### 9. Persistence, accounts and share links

- Trip state persists under `wanderwise-trip-v1`; saved trips under `wanderwise-saved-trips-v1`; theme under `wanderwise-theme`; live snapshots under `wanderwise-live-destinations-v1`.
- `TripForm.destination` stores the full live snapshot, and `TripForm.originCoords` / `destinationCoords` keep routing exact. `formFromTrip` carries all three through saves and shares.
- Saved trips are **device-local**. For cross-device sync, replace `tripService` persistence and the `savedTripsStore` actions with an authenticated API. Keep snapshots immutable and version them (`schemaVersion`) before migrating.
- Shared links put a base64url-encoded snapshot in the query string (`/shared?trip=…`). The snapshot is deflate-compressed (`CompressionStream('deflate-raw')`) and falls back to plain base64url where compression is unavailable, so a live trip link is roughly **3–6 KB** instead of ~17 KB. A one-character token prefix keeps older uncompressed links readable. For anything beyond demo use, store the snapshot server-side and share a short ID.
- For production sharing, `POST /api/trips/share` the snapshot, store it with a short ID (and optional expiry/privacy), then return `/shared/<id>`. Keep the current decoder as a fallback for old links.
- Never trust a shared payload blindly: validate the decoded JSON against the snapshot schema, cap its size, and render with the same components (no HTML injection).

## Accessibility and performance notes

- Light and dark palettes were tuned for WCAG AA; Lighthouse reports 100 accessibility on the main routes in both themes.
- Focus-visible rings, a skip link, meaningful landmarks, labelled form controls, live regions for toasts and `role="dialog"` modals are built in.
- `prefers-reduced-motion` disables CSS animation and Framer Motion page transitions via `useReducedMotion`.
- Charts expose per-segment accessible labels; map markers have popups and an explicit `ariaLabel` on the map region.
- Layout is verified at 360 px and 1440 px with no horizontal scrolling; wide tables/lists use intentional scroll containers.
- `/explore` and its 60 KB state GeoJSON are lazy-loaded; the atlas adds nothing to the initial planner download.
- The production bundle warns about the main chunk size (> 500 kB) because of Recharts, Leaflet, jsPDF and html2canvas. If this matters, lazy-load the budget/summary pages and the export libraries with `React.lazy`/dynamic `import()`.

## Deployment

The app ships as an Express server that serves both `/api` and the built SPA, so the simplest deployment is a single Node process:

```bash
npm ci
npm run build
NODE_ENV=production PORT=8787 WW_USER_AGENT="YourApp/1.0 (you@example.com)" npm start
```

Then put it behind a TLS reverse proxy (Caddy, nginx, Fly, Render, Railway, a container). Set `WW_ALLOWED_ORIGINS` to your public origin if you also host the frontend separately, and keep `NOMINATIM_EMAIL` set. The API is stateless apart from its in-memory cache, so horizontal scaling is safe — each instance warms its own cache.

Platform notes:

- **Render / Railway / Fly.io**: deploy the repo, build with `npm run build`, start with `npm start`, expose port 8787. Health check `/api/health`.
- **Vercel / Netlify**: the SPA alone can be hosted statically, but the live API needs a Node host (or port `server/index.ts` to serverless functions). Set `WW_API_URL` for the Vite dev proxy and `VITE_API_BASE_URL` (for example `https://api.example.com/api`) if the client and API live on different origins. Configure an SPA rewrite so `/trip/*`, `/saved` and `/shared` return the app shell.
- **Static-only**: the eight-destination curated catalogue, the India atlas and estimated fallbacks keep the planner usable without the API, but map picks will be labelled estimated.

### Rate limits and caching

The API allows `WW_RATE_LIMIT` requests (default 180) per IP per 5 minutes and caps provider work with `WW_PROVIDER_TIMEOUT_MS`. If you expect traffic, run your own Nominatim/Overpass/OSRM instances or move to keyed providers. The in-memory cache is per process; a shared Redis cache is the natural next step.

## Tests

```bash
npm test                      # unit tests
npx tsc -p tsconfig.json --noEmit
npx tsc -p tsconfig.server.json --noEmit
```

`src/utils/budget.test.ts` covers the budget maths: per-person vs per-vehicle transport, room counts, the 10% buffer, totals/per-day and over-budget detection. `src/utils/share.test.ts` covers compressed share links, legacy uncompressed links and rejection of truncated tokens. `npm run build` runs both TypeScript projects before bundling, so a type regression in the server or client fails the build. The service layer is intentionally pure/typed so it can be extended with contract tests against live adapters.

## Known limitations

- **Prices are estimates.** Live data supplies places, photos, weather and road distance; fares, hotel rates and activity costs are modelled from style tiers and distance, not bookable quotes.
- **Photo licensing varies.** Wikimedia Commons images carry per-file licences; the cards show the artist and licence, and the API returns attribution. Keep those credits visible.
- **Public providers have no SLA.** Nominatim, Overpass and the OSRM demo server are rate-limited and occasionally unavailable. The server serves stale cache and the client falls back to estimates, so screens degrade rather than break.
- **Weather** beyond the 14-day forecast window is a measured climate estimate, not a guarantee.
- **Saved trips and theme live in `localStorage`**, so they are per-browser and per-device.
- **Share links** embed a compressed snapshot (including a live destination) in the URL; long plans still make long links, so use short links for production sharing.
- **The itinerary generator is deterministic and rule-based**, not an LLM.
- The live destination snapshot is cached in `localStorage` for offline reloads; clearing site data removes it.

## License

Demo project for learning and portfolio use. Application code is provided as-is. Map data © OpenStreetMap contributors (ODbL); India state boundaries from Natural Earth (public domain, indicative only); Wikimedia content is CC BY-SA or per-file licensed; weather data from Open-Meteo (CC BY 4.0); routing from OSRM. Replace placeholder Picsum photography and review provider terms before production use.
