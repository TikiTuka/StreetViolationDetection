"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { CircleMarker, MapContainer, TileLayer, Tooltip } from "react-leaflet";
import type { MapPoint } from "@/types";

// Canvas renderer handles 10k+ points without lag (vs SVG which struggles past ~500)
const canvasRenderer = L.canvas({ padding: 0.5 });

interface MapViewProps {
  points: MapPoint[];
  selectedId: string | null;
  onPointSelect: (id: string) => void;
  loading: boolean;
}

export default function MapView({ points, selectedId, onPointSelect, loading }: MapViewProps) {
  return (
    <div className="relative h-full w-full">
      {loading && (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-white/80">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-500" />
            Đang tải dữ liệu bản đồ...
          </div>
        </div>
      )}

      {!loading && points.length > 0 && (
        <div className="absolute bottom-2 left-2 z-[1000] rounded-md bg-white/90 px-2 py-1 text-xs text-slate-500 shadow">
          {points.length.toLocaleString()} điểm
        </div>
      )}

      <MapContainer
        center={[16.07, 108.15]}
        zoom={14}
        className="h-full w-full"
        zoomControl
        preferCanvas
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {points.map((point) => {
          const isSelected = selectedId === point.provider_image_id;
          return (
            <CircleMarker
              key={point.provider_image_id}
              center={[point.latitude, point.longitude]}
              radius={isSelected ? 9 : 6}
              renderer={canvasRenderer}
              pathOptions={{
                color: isSelected ? "#ef4444" : "#3b82f6",
                fillColor: isSelected ? "#ef4444" : "#3b82f6",
                fillOpacity: isSelected ? 1 : 0.7,
                weight: isSelected ? 2 : 1,
              }}
              bubblingMouseEvents={false}
              eventHandlers={{ click: () => onPointSelect(point.provider_image_id) }}
            >
              {isSelected && (
                <Tooltip permanent direction="top" offset={[0, -6]}>
                  <span className="text-xs">{point.provider_image_id}</span>
                </Tooltip>
              )}
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
