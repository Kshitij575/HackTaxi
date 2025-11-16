// Simple distance & duration + straight-line polyline helpers

export function toRad(deg) {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371; // km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function estimateDurationMin(distance_km) {
  // Simple heuristic: 25 km/h average
  const hours = distance_km / 25;
  return Math.max(5, Math.round(hours * 60));
}

export function straightLineRoute({ origin, destination, steps = 20 }) {
  if (!origin || !destination) return [];
  const { lat: lat1, lng: lng1 } = origin;
  const { lat: lat2, lng: lng2 } = destination;
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    points.push({
      lat: lat1 + (lat2 - lat1) * t,
      lng: lng1 + (lng2 - lng1) * t
    });
  }
  return points;
}
