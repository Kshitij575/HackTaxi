const express = require('express');
const Ride = require('../models/Ride');
const Driver = require('../models/Driver');
const { updateZoneMetricsForRide, zoneFromLatLng } = require('../services/zoneService');
const { computeFare } = require('../services/pricingEngine');

const router = express.Router();

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function estimateDurationMin(distance_km) {
  const hours = distance_km / 25;
  return Math.max(5, Math.round(hours * 60));
}

// POST /api/rides
router.post('/', async (req, res) => {
  const { origin_lat, origin_lng, dest_lat, dest_lng, category } = req.body;

  const zoneId = zoneFromLatLng(origin_lat, origin_lng);
  const distance_km = haversineDistanceKm(origin_lat, origin_lng, dest_lat, dest_lng);
  const duration_min = estimateDurationMin(distance_km);

  // Pre-create ride skeleton to compute zone metrics
  const rideDoc = new Ride({
    origin_lat,
    origin_lng,
    dest_lat,
    dest_lng,
    category,
    distance_km,
    duration_min,
    zoneId
  });

  const { zone, multiplier, A, R, surgeState } = await updateZoneMetricsForRide(rideDoc);
   if (A === 0) {
    console.warn(`No ${rideDoc.category} drivers in zone ${rideDoc.zoneId}`);
    rideDoc.warning = 'No drivers of this category available in zone';
  }
  const fare_estimate = computeFare({ distance_km, duration_min, multiplier });
  rideDoc.ride_id = rideDoc._id.toString();
  rideDoc.distance_km = distance_km;
  rideDoc.duration_min = duration_min;
  rideDoc.A_at_request = A;
  rideDoc.R_at_request = R;
  rideDoc.A_ema = surgeState.A_ema;
  rideDoc.R_ema = surgeState.R_ema;
  rideDoc.availability_ratio = surgeState.availability_ratio;
  rideDoc.surge_multiplier_used = multiplier;
  rideDoc.fare_estimate = fare_estimate;

  await rideDoc.save();

  res.status(201).json(rideDoc);
});

// GET /api/rides
router.get('/', async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) filter.status = status;
  const rides = await Ride.find(filter).sort({ createdAt: -1 });
  res.json(rides);
});

// GET /api/rides/:id
router.get('/:id', async (req, res) => {
  const ride = await Ride.findById(req.params.id);
  if (!ride) return res.status(404).json({ message: 'Ride not found' });
  res.json(ride);
});

// POST /api/rides/:id/auto-assign
router.post('/:id/auto-assign', async (req, res) => {
  const ride = await Ride.findById(req.params.id);
  if (!ride) return res.status(404).json({ message: 'Ride not found' });

  const drivers = await Driver.find({ online: true, currentRideId: null, category: ride.category });
  if (!drivers.length) return res.status(400).json({ message: 'No available drivers for this category' });

  let best = drivers[0];
  let bestDist = Infinity;
  drivers.forEach((d) => {
    const dist = haversineDistanceKm(ride.origin_lat, ride.origin_lng, d.lat, d.lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  });

  ride.assigned_driver_id = best._id;
  ride.accepted_at = new Date();
  ride.status = 'assigned';
  await ride.save();

  // Mark driver as occupied
  best.currentRideId = ride._id;
  await best.save();

  res.json(ride);
});

// POST /api/rides/:id/assign
router.post('/:id/assign', async (req, res) => {
  const { driverId } = req.body;
  const ride = await Ride.findById(req.params.id);
  if (!ride) return res.status(404).json({ message: 'Ride not found' });

  const driver = await Driver.findById(driverId);
  if (!driver) return res.status(404).json({ message: 'Driver not found' });

  ride.assigned_driver_id = driverId;
  ride.accepted_at = new Date();
  ride.status = 'assigned';
  await ride.save();

  // Mark driver as occupied
  driver.currentRideId = ride._id;
  await driver.save();

  res.json(ride);
});

// POST /api/rides/:id/start
router.post('/:id/start', async (req, res) => {
  const ride = await Ride.findById(req.params.id);
  if (!ride) return res.status(404).json({ message: 'Ride not found' });

  ride.started_at = new Date();
  ride.status = 'in_progress';
  await ride.save();
  res.json(ride);
});

// POST /api/rides/:id/end
router.post('/:id/end', async (req, res) => {
  const ride = await Ride.findById(req.params.id);
  if (!ride) return res.status(404).json({ message: 'Ride not found' });

  ride.ended_at = new Date();
  ride.status = 'completed';
  if (!ride.final_fare) ride.final_fare = ride.fare_estimate;
  await ride.save();

  // Free up the driver
  if (ride.assigned_driver_id) {
    await Driver.findByIdAndUpdate(ride.assigned_driver_id, { currentRideId: null });
  }

  res.json(ride);
});

// POST /api/rides/:id/cancel
router.post('/:id/cancel', async (req, res) => {
  const ride = await Ride.findById(req.params.id);
  if (!ride) return res.status(404).json({ message: 'Ride not found' });

  ride.status = 'cancelled';
  ride.cancellation_fee = 0;
  await ride.save();

  res.json(ride);
});

// POST /api/rides/spawn (demo: generate random rides)
router.post('/spawn', async (req, res) => {
  const { count = 5, centerLat, centerLng, radiusKm = 3 } = req.body;
  const created = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * 2 * Math.PI;
    const r = Math.random() * radiusKm;
    const dLat = (r / 111) * Math.cos(angle);
    const dLng = (r / 111) * Math.sin(angle);
    const origin_lat = centerLat + dLat;
    const origin_lng = centerLng + dLng;
    const dest_lat = centerLat + dLat * 1.2;
    const dest_lng = centerLng + dLng * 1.2;
    const category = 'hatch';

    const zoneId = zoneFromLatLng(origin_lat, origin_lng);
    const distance_km = haversineDistanceKm(origin_lat, origin_lng, dest_lat, dest_lng);
    const duration_min = estimateDurationMin(distance_km);

    const rideDoc = new Ride({
      origin_lat,
      origin_lng,
      dest_lat,
      dest_lng,
      category,
      distance_km,
      duration_min,
      zoneId
    });

    const { multiplier, A, R, surgeState } = await updateZoneMetricsForRide(rideDoc);
    const fare_estimate = computeFare({ distance_km, duration_min, multiplier });

    rideDoc.ride_id = rideDoc._id.toString();
    rideDoc.A_at_request = A;
    rideDoc.R_at_request = R;
    rideDoc.A_ema = surgeState.A_ema;
    rideDoc.R_ema = surgeState.R_ema;
    rideDoc.availability_ratio = surgeState.availability_ratio;
    rideDoc.surge_multiplier_used = multiplier;
    rideDoc.fare_estimate = fare_estimate;

    await rideDoc.save();
    created.push(rideDoc);
  }
  res.status(201).json(created);
});

// POST /api/rides/fast-forward
router.post('/fast-forward', async (req, res) => {
  const { minutes = 30 } = req.body;
  const deltaMs = minutes * 60 * 1000;
  const rides = await Ride.find({ accepted_at: { $ne: null } });
  for (const r of rides) {
    r.accepted_at = new Date(r.accepted_at.getTime() - deltaMs);
    await r.save();
  }
  res.json({ updated: rides.length });
});

module.exports = router;
