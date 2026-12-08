import type {
  BudgetCategory,
  CrowdLevel,
  Interest,
  PhotoGenre,
  PlaceCategory,
  TravelStyle,
} from '@/types';

export const STYLE_META: Record<
  TravelStyle,
  { label: string; description: string; short: string }
> = {
  budget: {
    label: 'Budget',
    short: 'Budget',
    description: 'Hostels and guesthouses, trains and buses, street food',
  },
  standard: {
    label: 'Standard',
    short: 'Standard',
    description: 'Boutique stays, a mix of trains and cabs, good local restaurants',
  },
  luxury: {
    label: 'Luxury',
    short: 'Luxury',
    description: 'Heritage hotels, flights and private transfers, fine dining',
  },
};

export const INTEREST_META: Record<Interest, { label: string; description: string }> = {
  nature: { label: 'Nature', description: 'Forests, water, wildlife and quiet trails' },
  history: { label: 'History', description: 'Forts, palaces, ruins and old quarters' },
  food: { label: 'Food', description: 'Street stalls, thalis and local specialities' },
  adventure: { label: 'Adventure', description: 'Rafting, paragliding, treks and passes' },
  spiritual: { label: 'Spiritual', description: 'Temples, monasteries and hot springs' },
  shopping: { label: 'Shopping', description: 'Bazaars, crafts, textiles and markets' },
  photography: { label: 'Photography', description: 'Viewpoints, architecture and golden-hour spots' },
};

export const BUDGET_CATEGORY_META: Record<
  BudgetCategory,
  { label: string; color: string; description: string }
> = {
  transport: {
    label: 'Transport',
    color: '#0d857f',
    description: 'Getting there and back',
  },
  stay: { label: 'Stay', color: '#f97316', description: 'Rooms × nights' },
  food: { label: 'Food', color: '#eab308', description: 'Meals and chai' },
  local: { label: 'Local transport', color: '#38bdf8', description: 'Autos, cabs and metro' },
  activities: { label: 'Activities', color: '#a78bfa', description: 'Entry fees and experiences' },
  shopping: { label: 'Shopping & misc', color: '#f43f5e', description: 'Souvenirs and buffer spends' },
  buffer: { label: 'Emergency buffer', color: '#94a3b8', description: '10% safety net' },
};

export const PLACE_CATEGORY_META: Record<
  PlaceCategory,
  { label: string; color: string }
> = {
  History: { label: 'History', color: '#c2410c' },
  Nature: { label: 'Nature', color: '#15803d' },
  Food: { label: 'Food', color: '#b45309' },
  Adventure: { label: 'Adventure', color: '#7c3aed' },
  Spiritual: { label: 'Spiritual', color: '#0e7490' },
  Shopping: { label: 'Shopping', color: '#be185d' },
  Photography: { label: 'Photography', color: '#0369a1' },
  Beach: { label: 'Beach', color: '#0891b2' },
  Viewpoint: { label: 'Viewpoint', color: '#4d7c0f' },
};

export const PLACE_CATEGORIES = Object.keys(PLACE_CATEGORY_META) as PlaceCategory[];

export const PHOTO_GENRES: PhotoGenre[] = [
  'Sunrise',
  'Sunset',
  'Landscape',
  'Street',
  'Architecture',
  'Night',
  'Portrait',
];

export const CROWD_META: Record<CrowdLevel, { label: string; tone: string }> = {
  Low: { label: 'Low crowd', tone: 'text-emerald-800 dark:text-emerald-300' },
  Moderate: { label: 'Moderate crowd', tone: 'text-amber-800 dark:text-amber-300' },
  High: { label: 'Crowded', tone: 'text-rose-800 dark:text-rose-300' },
};

export const CURRENCY_OPTIONS = [
  { code: 'INR', label: 'INR — Indian Rupee', symbol: '₹' },
  { code: 'USD', label: 'USD — US Dollar', symbol: '$' },
  { code: 'EUR', label: 'EUR — Euro', symbol: '€' },
  { code: 'GBP', label: 'GBP — British Pound', symbol: '£' },
  { code: 'AED', label: 'AED — UAE Dirham', symbol: 'AED' },
] as const;

export const TRIP_STEPS = [
  { path: '/trip/transport', label: 'How to reach', short: 'Reach', icon: 'route' },
  { path: '/trip/budget', label: 'Budget', short: 'Budget', icon: 'wallet' },
  { path: '/trip/places', label: 'Nearby places', short: 'Places', icon: 'map-pin' },
  { path: '/trip/photos', label: 'Photo spots', short: 'Photos', icon: 'camera' },
  { path: '/trip/itinerary', label: 'Itinerary', short: 'Itinerary', icon: 'calendar' },
  { path: '/trip/summary', label: 'Trip summary', short: 'Summary', icon: 'clipboard' },
] as const;

export const TOAST_DURATION_MS = 4200;

export const DEFAULT_BUFFER_RATE = 0.1;
