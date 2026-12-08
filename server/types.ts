import type { Destination, LocalTransportOption, Place, PhotoSpot, WeatherDay } from '../src/types/index';

export interface DataMeta {
  source: 'live' | 'estimated';
  updatedAt: string;
  providers: string[];
  attribution: string;
}

export interface GeoSearchResult {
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

export interface DestinationPayload {
  destination: Destination;
  meta: DataMeta;
}

export interface PlacesPayload {
  places: Place[];
  meta: DataMeta;
}

export interface PhotosPayload {
  photos: PhotoSpot[];
  meta: DataMeta;
}

export interface WeatherPayload {
  days: WeatherDay[];
  meta: DataMeta;
  kind: 'forecast' | 'climate';
}

export interface RoutePayload {
  distanceKm: number;
  durationMinutes: number;
  source: 'live' | 'estimated';
  updatedAt: string;
}

export interface TransportHubs {
  airport: string;
  railhead: string;
  busStand: string;
}

export type { Destination, LocalTransportOption, Place, PhotoSpot, WeatherDay };
