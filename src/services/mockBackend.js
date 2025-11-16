// In-browser mock backend mirroring the real API shape.
// Used when VITE_USE_MOCK_BACKEND=true

import { computeFare, computeSurgeMultiplier } from './pricing';
import { haversineDistanceKm, estimateDurationMin } from './routing';

let drivers = [];
let rides = [];
let zones = {}; // zoneId -> { A_ema, R_ema, multiplier, ... }
let surgeConfig = {}; // global config override

const listeners = [];

function notify() {
  listeners.forEach((fn) => fn());
}

export function subscribe(fn) {
  listeners.push(fn);
  return () => {
    const idx = listeners.indexOf(fn);
    if (idx >= 0) listeners.splice(idx, 1);
  };
}

let idCounter = 1;
function genId(prefix) {
  return `${prefix}_${idCounter++}`;
}

function zoneFromLatLng(lat, lng) {
  // Simple 0.1 degree grid
  const zl = Math.floor(lat * 10) / 10;
  const zln = Math.floor(lng * 10) / 10;
  return `zone_${zl.toFixed(1)}_${zln.toFixed(1)}`;
}

function getZoneState(zoneId) {
  if (!zones[zoneId]) {
    zones[zoneId] = {
      zoneId,
      A_ema: 0,
      R_ema: 0,
      multiplier: 1,
      availability_ratio: 1,
      lastUpdated: new Date(),
      multiplier_history: [],
      config: {},
      manualOverride: null
    };
  }
  return zones[zoneId];
}

function snapshotBookings() {
  // For now rides array already has booking fields
  return rides;
}

export async function addDriver({ name, category, lat, lng }) {
  const driver = {
    _id: genId('drv'),
    name,
    category,
    lat,
    lng,
    online: true,
    createdAt: new Date()
  };
  drivers.push(driver);
  notify();
  return driver;
}

export async function getDrivers() {
  return drivers;
}

export async function setDriverAvailability(id, online) {
  const d = drivers.find((dr) => dr._id === id);
  if (d) d.online = online;
  notify();
  return d;
}

export async function spawnDrivers({ count, centerLat, centerLng, radiusKm = 2, category = 'hatch' }) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * 2 * Math.PI;
    const r = Math.random() * radiusKm;
    const dLat = (r / 111) * Math.cos(angle);
    const dLng = (r / 111) * Math.sin(angle);
    await addDriver({
      name: `DemoDriver ${drivers.length + 1}`,
      category,
      lat: centerLat + dLat,
      lng: centerLng + dLng
    });
  }
  return drivers;
}

export async function createRide({ origin_lat, origin_lng, dest_lat, dest_lng, category }) {
  const zoneId = zoneFromLatLng(origin_lat, origin_lng);
  const zoneState = getZoneState(zoneId);

  const A = drivers.filter((d) => d.online).length;
  const R = rides.filter((r) => r.zoneId === zoneId && r.status === 'requested').length + 1;

  const surgeState = computeSurgeMultiplier({
    A,
    R,
    prevState: zoneState,
    config: { ...zoneState.config, ...surgeConfig }
  });

  let multiplier = surgeState.multiplier;
  if (zoneState.manualOverride != null) multiplier = zoneState.manualOverride;

  Object.assign(zoneState, surgeState);
  zoneState.multiplier = multiplier;
  zoneState.multiplier_history.push({
    at: new Date(),
    multiplier
  });

  const distance_km = haversineDistanceKm(origin_lat, origin_lng, dest_lat, dest_lng);
  const duration_min = estimateDurationMin(distance_km);
  const fare_estimate = computeFare({
    distance_km,
    duration_min,
    multiplier
  });

  const ride = {
    _id: genId('ride'),
    timestamp_created: new Date(),
    ride_id: '',
    origin_lat,
    origin_lng,
    dest_lat,
    dest_lng,
    category,
    distance_km,
    duration_min,
    A_at_request: A,
    R_at_request: R,
    A_ema: zoneState.A_ema,
    R_ema: zoneState.R_ema,
    availability_ratio: zoneState.availability_ratio,
    surge_multiplier_used: multiplier,
    fare_estimate,
    final_fare: null,
    assigned_driver_id: null,
    accepted_at: null,
    started_at: null,
    ended_at: null,
    cancellation_fee: 0,
    status: 'requested',
    zoneId
  };
  ride.ride_id = ride._id;

  rides.push(ride);
  notify();
  return ride;
}

export async function getRides({ status } = {}) {
  if (status) return rides.filter((r) => r.status === status);
  return rides;
}

export async function getRideById(id) {
  return rides.find((r) => r._id === id);
}

function nearestDriverForRide(ride) {
  const candidates = drivers.filter((d) => d.online);
  if (!candidates.length) return null;
  let best = candidates[0];
  let bestDist = Infinity;
  candidates.forEach((d) => {
    const dist = haversineDistanceKm(ride.origin_lat, ride.origin_lng, d.lat, d.lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  });
  return best;
}

export async function autoAssignRide(id) {
  const ride = await getRideById(id);
  if (!ride || ride.status !== 'requested') return ride;
  const drv = nearestDriverForRide(ride);
  if (!drv) return ride;
  ride.assigned_driver_id = drv._id;
  ride.accepted_at = new Date();
  ride.status = 'assigned';
  notify();
  return ride;
}

export async function assignRideToDriver(id, driverId) {
  const ride = await getRideById(id);
  if (!ride) return null;
  ride.assigned_driver_id = driverId;
  ride.accepted_at = new Date();
  ride.status = 'assigned';
  notify();
  return ride;
}

export async function startTrip(id) {
  const ride = await getRideById(id);
  if (!ride) return null;
  ride.started_at = new Date();
  ride.status = 'in_progress';
  notify();
  return ride;
}

export async function endTrip(id) {
  const ride = await getRideById(id);
  if (!ride) return null;
  ride.ended_at = new Date();
  ride.status = 'completed';
  ride.final_fare = ride.fare_estimate;
  notify();
  return ride;
}

export async function cancelRide(id) {
  const ride = await getRideById(id);
  if (!ride) return null;
  ride.status = 'cancelled';
  ride.cancellation_fee = 0;
  notify();
  return ride;
}

export async function getBookingsLog(filters = {}) {
  // Very simple filtering on status/category
  let data = snapshotBookings();
  if (filters.status) data = data.filter((b) => b.status === filters.status);
  if (filters.category) data = data.filter((b) => b.category === filters.category);
  return data;
}

export async function spawnRequests({ count = 5, centerLat, centerLng, radiusKm = 3 }) {
  const res = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * 2 * Math.PI;
    const r = Math.random() * radiusKm;
    const dLat = (r / 111) * Math.cos(angle);
    const dLng = (r / 111) * Math.sin(angle);
    const originLat = centerLat + dLat;
    const originLng = centerLng + dLng;
    const destLat = centerLat + dLat * 1.2;
    const destLng = centerLng + dLng * 1.2;
    res.push(
      await createRide({
        origin_lat: originLat,
        origin_lng: originLng,
        dest_lat: destLat,
        dest_lng: destLng,
        category: 'hatch'
      })
    );
  }
  return res;
}

export async function fastForwardAcceptedAt({ minutes = 30 }) {
  const deltaMs = minutes * 60 * 1000;
  rides.forEach((r) => {
    if (r.accepted_at) r.accepted_at = new Date(r.accepted_at.getTime() - deltaMs);
  });
  notify();
  return rides;
}

export async function getSurgeZones() {
  return Object.values(zones);
}

export async function getSurgeZone(zoneId) {
  return getZoneState(zoneId);
}

export async function updateSurgeConfig(globalConfig) {
  surgeConfig = { ...surgeConfig, ...globalConfig };
  return surgeConfig;
}

export async function manualOverride(zoneId, multiplier) {
  const z = getZoneState(zoneId);
  z.manualOverride = multiplier;
  return z;
}
