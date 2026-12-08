import destinationsData from './destinations.json';
import citiesData from './cities.json';
import placesData from './places.json';
import photoSpotsData from './photoSpots.json';
import transportData from './transport.json';
import weatherData from './weather.json';
import packingData from './packing.json';
import { getRegisteredDestination } from '@/data/liveDestinations';
import type {
  City,
  Destination,
  LocalTransportOption,
  PhotoSpot,
  Place,
  TravelStyle,
  TransportHubInfo,
  TransportMode,
  WeatherCondition,
} from '@/types';

export interface TransportModeConfig {
  mode: TransportMode;
  label: string;
  speedKmph: number;
  overheadMinutes: number;
  distanceMultiplier: number;
  baseFare: { min: number; max: number };
  perKm: { min: number; max: number };
  pricing: 'perPerson' | 'perVehicle';
  comfort: 1 | 2 | 3 | 4 | 5;
  frequency: string;
  pros: string[];
  cons: string[];
  bestFor: string;
  recommendedForStyles: TravelStyle[];
}

interface TransportData {
  modes: TransportModeConfig[];
  destinations: Record<string, TransportHubInfo>;
  local: Record<string, LocalTransportOption[]>;
}

export interface WeatherPattern {
  condition: WeatherCondition;
  label: string;
  highC: number;
  lowC: number;
  precipitationChance: number;
}

interface PackingData {
  base: { category: string; items: string[] }[];
  extras: Record<string, string[]>;
}

export const destinations = destinationsData as Destination[];
export const cities = citiesData as City[];
export const places = placesData as Place[];
export const photoSpots = photoSpotsData as PhotoSpot[];
export const transport = transportData as unknown as TransportData;
export const weatherPatterns = weatherData as Record<string, WeatherPattern[]>;
export const packing = packingData as PackingData;

export function getDestinationById(id: string | null | undefined): Destination | undefined {
  if (!id) return undefined;
  return (
    getRegisteredDestination(id) ??
    destinations.find((destination) => destination.id === id)
  );
}

export function getPlacesForDestination(destinationId: string): Place[] {
  return places.filter((place) => place.destinationId === destinationId);
}

export function getPhotoSpotsForDestination(destinationId: string): PhotoSpot[] {
  return photoSpots.filter((spot) => spot.destinationId === destinationId);
}

export function getTransportHub(destinationId: string): TransportHubInfo | undefined {
  return transport.destinations[destinationId];
}

export function getLocalTransport(destinationId: string): LocalTransportOption[] {
  return transport.local[destinationId] ?? [];
}
