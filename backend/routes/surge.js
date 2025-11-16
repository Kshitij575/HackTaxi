const express = require('express');
const Zone = require('../models/Zone');
const Driver = require('../models/Driver');
const Ride = require('../models/Ride');
const { listZones, updateGlobalConfig, setManualOverride, zoneFromLatLng, getOrCreateZone } = require('../services/zoneService');

const router = express.Router();

// GET /api/surge/zones
router.get('/zones', async (req, res) => {
  try {
    const zones = await listZones();
    
    // Enrich zones with live driver and rider counts
    const enriched = await Promise.all(zones.map(async (zone) => {
      const zoneDoc = zone.toObject();
      const drivers = await Driver.countDocuments({ online: true, zoneId: zone.zoneId });
      // Count all riders in requested status (not just assigned/in_progress)
      const riders = await Ride.countDocuments({ zoneId: zone.zoneId, status: 'requested' });
      
      console.log(`Zone ${zone.zoneId}: ${drivers} drivers, ${riders} riders`);
      
      return {
        ...zoneDoc,
        live_drivers: drivers,
        live_riders: riders
      };
    }));
    
    res.json(enriched);
  } catch (err) {
    console.error('Error fetching zones:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/surge/:zoneId
router.get('/:zoneId', async (req, res) => {
  try {
    const zone = await Zone.findOne({ zoneId: req.params.zoneId });
    if (!zone) return res.status(404).json({ message: 'Zone not found' });
    
    const drivers = await Driver.countDocuments({ online: true, zoneId: req.params.zoneId });
    const riders = await Ride.countDocuments({ zoneId: req.params.zoneId, status: 'requested' });
    
    res.json({
      ...zone.toObject(),
      live_drivers: drivers,
      live_riders: riders
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/surge/zone/create - manually create a zone
router.post('/zone/create', async (req, res) => {
  try {
    const { lat, lng } = req.body;
    if (lat == null || lng == null) {
      return res.status(400).json({ error: 'lat and lng required' });
    }
    
    const zoneId = zoneFromLatLng(lat, lng);
    const zone = await getOrCreateZone(zoneId);
    
    res.status(201).json(zone);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/surge/config (global config)
router.patch('/config', async (req, res) => {
  try {
    await updateGlobalConfig(req.body || {});
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/surge/:zoneId/config (zone-specific config)
router.patch('/:zoneId/config', async (req, res) => {
  try {
    const zone = await Zone.findOne({ zoneId: req.params.zoneId });
    if (!zone) return res.status(404).json({ message: 'Zone not found' });
    
    zone.config = { ...(zone.config || {}), ...req.body };
    await zone.save();
    res.json(zone);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/surge/:zoneId/manual-override
router.patch('/:zoneId/manual-override', async (req, res) => {
  try {
    const { multiplier } = req.body;
    const m = multiplier == null ? null : Number(multiplier);
    const zone = await setManualOverride(req.params.zoneId, m);
    res.json(zone);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
