import React from 'react';
import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet';
import L from 'leaflet';

// Simple icon fix for Vite
const icon = new L.Icon({
  iconUrl:
    'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl:
    'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl:
    'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

const driverIcon = new L.DivIcon({
  html: '<div style="background:#22c55e;border-radius:9999px;width:12px;height:12px;border:2px solid #064e3b;"></div>',
  className: ''
});

const MapLeaflet = ({ origin, destination, drivers = [], routePoints = [] }) => {
  const center =
    origin || destination || (drivers[0] && { lat: drivers[0].lat, lng: drivers[0].lng }) || {
      lat: 19.076,
      lng: 72.8777
    };

  const positions =
    routePoints.length > 0 && routePoints.map((p) => [p.lat, p.lng]);

  return (
    <div className="h-full rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={12}
        className="h-full w-full"
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {origin && <Marker position={[origin.lat, origin.lng]} icon={icon} />}
        {destination && <Marker position={[destination.lat, destination.lng]} icon={icon} />}
        {drivers.map((d) => (
          <Marker
            key={d._id}
            position={[d.lat, d.lng]}
            icon={driverIcon}
          />
        ))}
        {positions && positions.length > 1 && (
          <Polyline positions={positions} />
        )}
      </MapContainer>
    </div>
  );
};

export default MapLeaflet;
