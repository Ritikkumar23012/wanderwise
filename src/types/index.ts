/**
 * Shared domain types for WanderWise.
 * The service layer returns these shapes, so a real API can replace the
 * mock implementation without touching components.
 */

export type TravelStyle = 'budget' | 'standard' | 'luxury';

export const INTERESTS = [
  'nature',
  'history',
  'food',
  'adventure',
  'spiritual',
  'shopping',
  'photography',
] as const;

export type Interest = (typeof INTERESTS)[number];

export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED'] as const;

export type CurrencyCode = (typeof CURRENCIES)[number];

export interface LatLng {
  lat: number;
  lng: number;
}

/** Provenance for live API data. */
export interface DataMeta {
  source: 'live' | 'estimated' | 'mock';
  updatedAt: string;
  providers: string[];
  attribution: string;
}

export interface GeocodeResult {
  id: string;
  name: string;
  label: string;
  lat: number;
  lng: number;
  type: string;
  category?: string;
  state?: string;
  country?: string;
  countryCode?: string;
  importance?: number;
}

export interface City {
  id: string;
  name: string;
  state: string;
  coords: LatLng;
}

export interface Destination {
  id: string;
  name: string;
  state: string;
  country: string;
  tagline: string;
  description: string;
  coords: LatLng;
  /** Image seed or absolute URL. */
  heroImage: string;
  gallery: string[];
  bestTime: string;
  idealDays: number;
  tags: Interest[];
  highlights: string[];
  stayPerNight: Record<TravelStyle, number>;
  foodPerDay: Record<TravelStyle, number>;
  localTransportPerDay: Record<TravelStyle, number>;
  activitiesPerPerson: Record<TravelStyle, number>;
  shoppingPerPerson: Record<TravelStyle, number>;
  /** Live destinations carry their own transport hubs and local options. */
  hubs?: TransportHubInfo;
  local?: LocalTransportOption[];
  live?: boolean;
  meta?: DataMeta;
}

export type TransportMode = 'flight' | 'train' | 'bus' | 'car' | 'bike';

export type RouteMode =
  | 'walk'
  | 'cab'
  | 'auto'
  | 'metro'
  | 'bus'
  | 'train'
  | 'flight'
  | 'car'
  | 'bike'
  | 'ferry';

export type TripDirection = 'going' | 'return';

export interface RouteStep {
  id: string;
  mode: RouteMode;
  title: string;
  detail: string;
  durationMinutes: number | null;
  costNote?: string;
  tip?: string;
}

export interface TransportOption {
  id: string;
  mode: TransportMode;
  label: string;
  direction: TripDirection;
  distanceKm: number;
  durationMinutes: number;
  /** Per person for perPerson pricing, otherwise total vehicle cost. */
  priceMin: number;
  priceMax: number;
  pricing: 'perPerson' | 'perVehicle';
  comfort: 1 | 2 | 3 | 4 | 5;
  frequency: string;
  pros: string[];
  cons: string[];
  bestFor: string;
  recommendedForStyles: TravelStyle[];
  steps: RouteStep[];
  score: number;
  recommended: boolean;
}

export interface LocalTransportOption {
  id: string;
  mode: string;
  name: string;
  fare: string;
  tips: string[];
  apps: string[];
}

export interface TransportHubInfo {
  airport: string;
  railhead: string;
  busStand: string;
  cityNote: string;
  lastMile: {
    cab: [number, number];
    auto: [number, number];
    bus: [number, number];
  };
}

export interface TransportPlan {
  origin: string;
  destination: Destination;
  originKnown: boolean;
  distanceKm: number;
  going: TransportOption[];
  returning: TransportOption[];
  recommendedGoingId: string;
  recommendedReturnId: string;
  local: LocalTransportOption[];
  hubs: TransportHubInfo;
  routeMeta?: {
    source: 'live' | 'estimated';
    distanceKm: number;
    durationMinutes: number;
    updatedAt: string;
  };
}

export type BudgetCategory =
  | 'transport'
  | 'stay'
  | 'food'
  | 'local'
  | 'activities'
  | 'shopping'
  | 'buffer';

export type BudgetUnit =
  | 'person'
  | 'room-night'
  | 'person-day'
  | 'day'
  | 'trip';

export interface BudgetItem {
  id: string;
  label: string;
  category: BudgetCategory;
  unit: BudgetUnit;
  rate: number;
  quantity: number;
  amount: number;
  editable: boolean;
  note?: string;
  min?: number;
  max?: number;
  step?: number;
}

export interface BudgetSummary {
  lineItems: BudgetItem[];
  subtotal: number;
  bufferRate: number;
  bufferAmount: number;
  total: number;
  perPerson: number;
  perDay: number;
  travelers: number;
  days: number;
  maxBudget: number | null;
  overBudget: boolean;
  overBy: number;
}

export interface StyleComparison {
  style: TravelStyle;
  total: number;
  perPerson: number;
  perDay: number;
}

export interface SavingsSuggestion {
  id: string;
  title: string;
  detail: string;
  savings: number;
}

export type PlaceCategory =
  | 'History'
  | 'Nature'
  | 'Food'
  | 'Adventure'
  | 'Spiritual'
  | 'Shopping'
  | 'Photography'
  | 'Beach'
  | 'Viewpoint';

export interface Place {
  id: string;
  destinationId: string;
  name: string;
  category: PlaceCategory;
  distanceKm: number;
  travelTimeMinutes: number;
  entryFee: number;
  bestTime: string;
  rating: number;
  popularity: number;
  familyFriendly: boolean;
  coords: LatLng;
  image: string;
  description: string;
  imageCredit?: string;
  meta?: DataMeta;
}

export type PhotoGenre =
  | 'Sunrise'
  | 'Sunset'
  | 'Landscape'
  | 'Street'
  | 'Architecture'
  | 'Night'
  | 'Portrait';

export type CrowdLevel = 'Low' | 'Moderate' | 'High';

export type TimeOfDay =
  | 'Sunrise'
  | 'Golden hour'
  | 'Sunset'
  | 'Blue hour'
  | 'Night'
  | 'Daytime';

export interface PhotoSpot {
  id: string;
  destinationId: string;
  name: string;
  image: string;
  coords: LatLng;
  genres: PhotoGenre[];
  whyGreat: string;
  bestTimeOfDay: TimeOfDay;
  bestSeason: string;
  crowdLevel: CrowdLevel;
  entryFee: number;
  tripodAllowed: boolean;
  droneAllowed: boolean;
  proTip: string;
  instagramFavorite: boolean;
  hiddenGem: boolean;
  rating: number;
  imageCredit?: string;
  sourceUrl?: string;
  meta?: DataMeta;
}

export type WeatherCondition =
  | 'sunny'
  | 'partly-cloudy'
  | 'cloudy'
  | 'rain'
  | 'thunder'
  | 'snow';

export interface WeatherDay {
  date: string;
  condition: WeatherCondition;
  label: string;
  highC: number;
  lowC: number;
  precipitationChance: number;
  meta?: DataMeta;
}

export interface ItineraryStop {
  id: string;
  refId: string;
  kind: 'place' | 'photo' | 'custom';
  name: string;
  timeSlot: string;
  durationMinutes: number;
  travelMinutesFromPrev: number;
  cost: number;
  notes: string;
  coords: LatLng;
  image: string;
  category: string;
}

export interface ItineraryDay {
  id: string;
  date: string;
  title: string;
  weather: WeatherDay | null;
  stops: ItineraryStop[];
}

export interface PackingItem {
  id: string;
  label: string;
  category: string;
  checked: boolean;
}

export interface TripForm {
  origin: string;
  destinationId: string | null;
  startDate: string;
  endDate: string;
  adults: number;
  children: number;
  style: TravelStyle;
  interests: Interest[];
  currency: CurrencyCode;
  /** Coordinates from the map picker, used for live routing. */
  originCoords?: LatLng;
  destinationCoords?: LatLng;
  /** Full snapshot of a live (non-curated) destination for offline restore. */
  destination?: Destination;
}

export interface Trip extends TripForm {
  id: string;
  createdAt: string;
}

export interface SelectedTransport {
  goingId: string;
  returnId: string;
}

export interface TripSnapshot {
  form: TripForm;
  budgetItems: BudgetItem[] | null;
  maxBudget: number;
  selectedTransport: SelectedTransport | null;
  itinerary: ItineraryDay[];
  packing: PackingItem[];
}

export interface SavedTrip {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  snapshot: TripSnapshot;
  totalCost: number;
}

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  title: string;
  message?: string;
  tone: ToastTone;
}

export type XpLevel =
  | 'Curious traveller'
  | 'Weekend explorer'
  | 'Seasoned wanderer'
  | 'Trip architect';
