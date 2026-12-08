import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { divIcon } from 'leaflet';
import type { LatLng } from '@/types';
import { cn } from '@/utils/cn';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  subtitle?: string;
  kind?: 'pin' | 'camera';
  tone?: string;
}

interface MapViewProps {
  markers: MapMarker[];
  center?: LatLng;
  zoom?: number;
  height?: number;
  className?: string;
  ariaLabel?: string;
}

const PIN_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
const CAMERA_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z"/><circle cx="12" cy="13" r="3.5"/></svg>';

function markerIcon(kind: 'pin' | 'camera', tone: string) {
  const svg = kind === 'camera' ? CAMERA_SVG : PIN_SVG;
  return divIcon({
    className: 'ww-marker',
    html: `<div class="ww-marker__body" style="--marker-color:${tone}"><span class="ww-marker__glyph">${svg}</span></div>`,
    iconSize: [34, 42],
    iconAnchor: [17, 40],
    popupAnchor: [0, -38],
  });
}

function FitBounds({ points, singleZoom }: { points: [number, number][]; singleZoom: number }) {
  const map = useMap();
  const key = points.map((point) => point.join(',')).join('|');

  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], singleZoom);
      return;
    }
    map.fitBounds(points, {
      padding: [40, 40],
      maxZoom: 14,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key, singleZoom]);

  return null;
}

export function MapView({
  markers,
  center,
  zoom = 12,
  height = 420,
  className,
  ariaLabel = 'Map of recommended places',
}: MapViewProps) {
  const points = useMemo<[number, number][]>(
    () => markers.map((marker) => [marker.lat, marker.lng]),
    [markers],
  );
  const fallbackCenter: [number, number] = center
    ? [center.lat, center.lng]
    : points[0] ?? [22.9734, 78.6569];
  const icons = useMemo(
    () => ({
      pin: markerIcon('pin', '#0d857f'),
      camera: markerIcon('camera', '#f97316'),
    }),
    [],
  );

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl border border-ink-900/10 bg-brand-50 shadow-sm dark:border-white/10 dark:bg-ink-800',
        className,
      )}
      style={{ height }}
      role="region"
      aria-label={ariaLabel}
    >
      <MapContainer
        center={fallbackCenter}
        zoom={zoom}
        scrollWheelZoom={false}
        className="h-full w-full"
        attributionControl
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds points={points} singleZoom={zoom} />
        {markers.map((marker) => (
          <Marker
            key={marker.id}
            position={[marker.lat, marker.lng]}
            icon={marker.kind === 'camera' ? icons.camera : icons.pin}
            title={marker.label}
          >
            <Popup>
              <div className="min-w-32">
                <p className="text-sm font-bold text-ink-900">{marker.label}</p>
                {marker.subtitle ? (
                  <p className="mt-0.5 text-xs text-ink-700/70">{marker.subtitle}</p>
                ) : null}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
