import { useEffect } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { getIndiaStateByIso } from '@/data/indiaStates';
import { cn } from '@/utils/cn';

interface IndiaStateMapProps {
  data: FeatureCollection;
  selectedIso: string | null;
  onSelect: (iso: string) => void;
  focus: { lat: number; lng: number } | null;
  className?: string;
}

type IndiaFeature = Feature<Geometry, { iso?: string; name?: string }>;

const BASE_STYLE = {
  color: '#9dc2bc',
  weight: 0.9,
  fillColor: '#d7ece8',
  fillOpacity: 0.65,
};

function styleFor(feature: IndiaFeature | undefined, selectedIso: string | null) {
  const iso = feature?.properties?.iso;
  const selected = Boolean(iso) && iso === selectedIso;
  const known = Boolean(getIndiaStateByIso(iso));
  return {
    color: selected ? '#0b6b63' : '#9dc2bc',
    weight: selected ? 2.4 : 0.9,
    fillColor: selected ? '#0d857f' : known ? '#cfe9e4' : '#e6ebe9',
    fillOpacity: selected ? 0.82 : known ? 0.62 : 0.45,
  };
}

function StateBoundaries({
  data,
  selectedIso,
  onSelect,
}: {
  data: FeatureCollection;
  selectedIso: string | null;
  onSelect: (iso: string) => void;
}) {
  const map = useMap();

  useEffect(() => {
    const layer = L.geoJSON(data as FeatureCollection, {
      style: (feature) => styleFor(feature as IndiaFeature, selectedIso),
      onEachFeature: (feature, featureLayer) => {
        const iso = (feature as IndiaFeature).properties?.iso;
        const name = (feature as IndiaFeature).properties?.name;
        if (!iso) return;
        featureLayer.on({
          click: () => onSelect(iso),
          mouseover: () => {
            if (iso === selectedIso) return;
            (featureLayer as L.Path).setStyle({
              weight: 2,
              color: '#0b6b63',
              fillOpacity: 0.75,
            });
            (featureLayer as L.Path).bringToFront();
          },
          mouseout: () => {
            (featureLayer as L.Path).setStyle(styleFor(feature as IndiaFeature, selectedIso));
            if (iso === selectedIso) (featureLayer as L.Path).bringToFront();
          },
        });
        featureLayer.bindTooltip(name ?? 'India', {
          sticky: true,
          direction: 'top',
          opacity: 0.95,
        });
      },
    }).addTo(map);

    return () => {
      layer.remove();
    };
  }, [data, map, onSelect, selectedIso]);

  return null;
}

function FlyToState({ focus }: { focus: { lat: number; lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (!focus) return;
    map.flyTo([focus.lat, focus.lng], 6, { duration: 0.9 });
  }, [focus, map]);
  return null;
}

export function IndiaStateMap({ data, selectedIso, onSelect, focus, className }: IndiaStateMapProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl border border-ink-900/10 bg-brand-50 shadow-sm dark:border-white/10 dark:bg-ink-800',
        className,
      )}
      role="region"
      aria-label="Interactive map of India. Select a state to see its best places."
    >
      <MapContainer
        center={[22.9, 79.4]}
        zoom={4}
        minZoom={3}
        maxZoom={11}
        scrollWheelZoom={false}
        className="h-full w-full"
        attributionControl
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · boundaries: Natural Earth'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <StateBoundaries data={data} selectedIso={selectedIso} onSelect={onSelect} />
        <FlyToState focus={focus} />
      </MapContainer>
    </div>
  );
}
