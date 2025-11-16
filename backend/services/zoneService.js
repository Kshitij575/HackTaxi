const Zone = require('../models/Zone');
const Driver = require('../models/Driver');
const Ride = require('../models/Ride');
const { computeSurgeMultiplier } = require('./pricingEngine');

function zoneFromLatLng(lat, lng) {
  const zl = Math.floor(lat * 10) / 10;
  const zln = Math.floor(lng * 10) / 10;
  return `zone_${zl.toFixed(1)}_${zln.toFixed(1)}`;
}

async function getOrCreateZone(zoneId) {
  let zone = await Zone.findOne({ zoneId });
  if (!zone) {
    zone = await Zone.create({ zoneId });
  }
  return zone;
}

async function updateZoneMetricsForRide(rideDoc) {
  const zoneId = rideDoc.zoneId;
  const category = rideDoc.category || null; // ensure category is defined
  const zone = await getOrCreateZone(zoneId);

  // 📌 1) Count A and R per zone + category
  const A = await Driver.countDocuments({
    online: true,
    zoneId: zoneId,
    ...(category ? { category } : {})
  });

  const R =
    (await Ride.countDocuments({
      zoneId,
      status: 'requested',
      ...(category ? { category } : {})
    })) + 1;

  // 📌 2) Define prevState ONCE so you can use it in both computeSurgeMultiplier and logs
  const prevState = zone.toObject();

  const surgeState = computeSurgeMultiplier({
    A,
    R,
    prevState,
    config: zone.config || {}
  });

  // 📌 3) Debug log now uses prevState safely
  console.log('[SURGE DEBUG]', {
    zoneId,
    category,
    A,
    R,
    A_ema: surgeState.A_ema,
    R_ema: surgeState.R_ema,
    availability_ratio: surgeState.availability_ratio,
    prevMultiplier: prevState.multiplier,
    newMultiplier: surgeState.multiplier
  });

  let multiplier = surgeState.multiplier;
  if (zone.manualOverride != null) multiplier = zone.manualOverride;

  zone.A_ema = surgeState.A_ema;
  zone.R_ema = surgeState.R_ema;
  zone.availability_ratio = surgeState.availability_ratio;
  zone.multiplier = multiplier;
  zone.lastUpdated = surgeState.lastUpdated || new Date();

  // 📌 4) Ensure history array exists (it should from schema, but this is defensive)
  if (!Array.isArray(zone.multiplier_history)) {
    zone.multiplier_history = [];
  }

  zone.multiplier_history.push({
    at: zone.lastUpdated,
    multiplier
  });

  await zone.save();

  return { zone, multiplier, A, R, surgeState };
}

async function listZones() {
  return Zone.find().sort({ zoneId: 1 });
}

async function updateGlobalConfig(configPatch) {
  // For simplicity, store on each zone as config override applied lazily.
  const zones = await Zone.find();
  for (const zone of zones) {
    zone.config = { ...(zone.config || {}), ...configPatch };
    await zone.save();
  }
  return true;
}

async function setManualOverride(zoneId, multiplier) {
  const zone = await getOrCreateZone(zoneId);
  zone.manualOverride = multiplier;
  await zone.save();
  return zone;
}

module.exports = {
  zoneFromLatLng,
  getOrCreateZone,
  updateZoneMetricsForRide,
  listZones,
  updateGlobalConfig,
  setManualOverride
};
