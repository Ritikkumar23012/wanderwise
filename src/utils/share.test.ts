import { describe, expect, it } from 'vitest';
import type { Destination, ItineraryDay, TripForm, TripSnapshot } from '@/types';
import { decodeSnapshot, encodeSnapshot } from './share';

const destination = {
  id: 'live-jaipur-26.92-75.82',
  name: 'Jaipur',
  state: 'Rajasthan',
  country: 'India',
  tagline: 'The Pink City',
  description: 'Live guide for Jaipur.',
  coords: { lat: 26.92, lng: 75.82 },
  heroImage: 'https://example.com/hero.jpg',
  gallery: Array.from(
    { length: 12 },
    (_, index) => `https://commons.wikimedia.org/wiki/Special:FilePath/Example_${index}.jpg`,
  ),
  bestTime: 'October to March',
  idealDays: 3,
  tags: ['history'],
  highlights: ['See Amber Fort', 'See Hawa Mahal'],
  stayPerNight: { budget: 900, standard: 1800, luxury: 4200 },
  foodPerDay: { budget: 400, standard: 800, luxury: 1600 },
  localTransportPerDay: { budget: 100, standard: 250, luxury: 600 },
  activitiesPerPerson: { budget: 150, standard: 350, luxury: 800 },
  shoppingPerPerson: { budget: 200, standard: 500, luxury: 1200 },
  live: true,
} as Destination;

const form: TripForm = {
  origin: 'Delhi',
  destinationId: destination.id,
  startDate: '2026-12-28',
  endDate: '2026-12-30',
  adults: 2,
  children: 0,
  style: 'standard',
  interests: ['history'],
  currency: 'INR',
  originCoords: { lat: 28.61, lng: 77.21 },
  destinationCoords: { lat: 26.92, lng: 75.82 },
  destination,
};

const itinerary: ItineraryDay[] = [
  {
    id: 'day-1',
    date: '2026-12-28',
    title: 'Day 1',
    weather: null,
    stops: [
      {
        id: 'stop-1',
        refId: 'live-place-1',
        kind: 'place',
        name: 'Amber Fort',
        timeSlot: '09:00',
        durationMinutes: 90,
        travelMinutesFromPrev: 25,
        cost: 200,
        notes: 'Arrive early to beat the queue and the midday heat.',
        coords: { lat: 26.985, lng: 75.851 },
        image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Amber_Fort.jpg',
        category: 'History',
      },
    ],
  },
];

const snapshot: TripSnapshot = {
  form,
  budgetItems: null,
  maxBudget: 30000,
  selectedTransport: null,
  itinerary,
  packing: [{ id: 'pack-1', label: 'Sunscreen', category: 'essentials', checked: false }],
};

const plainLength = JSON.stringify(snapshot).length;

describe('share links', () => {
  it('round-trips a live snapshot and keeps the link small', async () => {
    const token = await encodeSnapshot(snapshot);
    expect(token.startsWith('z')).toBe(true);

    const decoded = await decodeSnapshot(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.form.destination?.name).toBe('Jaipur');
    expect(decoded?.form.destinationCoords).toEqual({ lat: 26.92, lng: 75.82 });
    expect(decoded?.itinerary[0]?.stops[0]?.name).toBe('Amber Fort');

    // Compression should comfortably beat plain JSON + base64 growth.
    expect(token.length).toBeLessThan(plainLength * 0.75);
    expect(token.length).toBeLessThan(8000);
  });

  it('reads the older uncompressed format', async () => {
    const json = JSON.stringify(snapshot);
    const legacy = btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    const decoded = await decodeSnapshot(legacy);
    expect(decoded?.form.destinationId).toBe(form.destinationId);

    const prefixed = `j${legacy}`;
    expect((await decodeSnapshot(prefixed))?.maxBudget).toBe(30000);
  });

  it('rejects truncated or unrelated tokens', async () => {
    expect(await decodeSnapshot('')).toBeNull();
    expect(await decodeSnapshot('not-a-link')).toBeNull();
    expect(await decodeSnapshot('zbm90LWpzb24')).toBeNull();
  });
});
