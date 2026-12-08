import statesData from './indiaStates.json';

export type IndiaRegion = 'North' | 'South' | 'East' | 'West' | 'Central' | 'Northeast';

export interface IndiaStatePlace {
  name: string;
  city: string;
  category: string;
  note: string;
}

export interface IndiaState {
  id: string;
  /** ISO 3166-2 code used to match the boundary in the map GeoJSON. */
  iso: string;
  name: string;
  type: 'State' | 'Union Territory';
  region: IndiaRegion;
  capital: string;
  hub: { name: string; lat: number; lng: number };
  bestTime: string;
  summary: string;
  /** Curated destination ids that live in this state. */
  destinations: string[];
  places: IndiaStatePlace[];
}

export const indiaStates = statesData as IndiaState[];

export const INDIA_REGIONS: IndiaRegion[] = [
  'North',
  'West',
  'Central',
  'East',
  'Northeast',
  'South',
];

export const indiaPlaceCount = indiaStates.reduce((total, state) => total + state.places.length, 0);

export function getIndiaStateById(id: string | null | undefined): IndiaState | undefined {
  if (!id) return undefined;
  return indiaStates.find((state) => state.id === id);
}

export function getIndiaStateByIso(iso: string | null | undefined): IndiaState | undefined {
  if (!iso) return undefined;
  return indiaStates.find((state) => state.iso === iso);
}

export function statesInRegion(region: IndiaRegion | 'All'): IndiaState[] {
  return region === 'All'
    ? indiaStates
    : indiaStates.filter((state) => state.region === region);
}
