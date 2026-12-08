import {
  Bike,
  Bus,
  Car,
  CarTaxiFront,
  Footprints,
  Plane,
  Ship,
  TrainFront,
  TramFront,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { RouteMode, TransportMode } from '@/types';

export const TRANSPORT_ICON: Record<TransportMode, LucideIcon> = {
  flight: Plane,
  train: TrainFront,
  bus: Bus,
  car: Car,
  bike: Bike,
};

export const ROUTE_ICON: Record<RouteMode, LucideIcon> = {
  walk: Footprints,
  cab: CarTaxiFront,
  auto: CarTaxiFront,
  metro: TramFront,
  bus: Bus,
  train: TrainFront,
  flight: Plane,
  car: Car,
  bike: Bike,
  ferry: Ship,
};

export const ROUTE_LABEL: Record<RouteMode, string> = {
  walk: 'Walk',
  cab: 'Cab',
  auto: 'Auto',
  metro: 'Metro',
  bus: 'Bus',
  train: 'Train',
  flight: 'Flight',
  car: 'Car',
  bike: 'Bike',
  ferry: 'Ferry',
};
