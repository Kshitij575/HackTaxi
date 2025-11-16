const express = require('express');
const Driver = require('../models/Driver');
const { zoneFromLatLng } = require('../services/zoneService');

const router = express.Router();

// GET /api/drivers?batchId=<id>
router.get('/', async (req, res) => {
  const { batchId } = req.query;
  const query = batchId ? { batchId } : {};
  const drivers = await Driver.find(query).sort({ createdAt: -1 });
  res.json(drivers);
});

// POST /api/drivers
router.post('/', async (req, res) => {
  const { name, category, lat, lng } = req.body;
 if (lat == null || lng == null) {
      return res.status(400).json({ message: 'lat and lng are required' });
    }

    const numericLat = Number(lat);
    const numericLng = Number(lng);
    const zoneId = zoneFromLatLng(numericLat, numericLng); // 👈 compute zone

    const driver = await Driver.create({
      name: name || 'Driver',
      category,
      lat: numericLat,
      lng: numericLng,
      zoneId,         // 👈 store zoneId
      online: true
  });
  res.status(201).json(driver);
});

// PATCH /api/drivers/:id/availability
router.patch('/:id/availability', async (req, res) => {
  const { online } = req.body;
  const driver = await Driver.findByIdAndUpdate(
    req.params.id,
    { online },
    { new: true }
  );
  if (!driver) return res.status(404).json({ message: 'Driver not found' });
  res.json(driver);
});

// POST /api/drivers/spawn
router.post('/spawn', async (req, res) => {
  try {
    const { count = 3, centerLat = 19.076, centerLng = 72.8777, radiusKm = 3, category } = req.body;
    const categories = ['hatch', 'sedan', 'suv', 'premium'];
    const batchId = `batch_${Date.now()}`;
    const created = [];

    for (let i = 0; i < count; i++) {
      // pick category: use requested category unless it's 'random' (or missing) -> pick random
      const cat = category && category !== 'random' ? category : categories[Math.floor(Math.random() * categories.length)];

      // random point within radiusKm of center (approx)
      const angle = Math.random() * 2 * Math.PI;
      const r = Math.sqrt(Math.random()) * radiusKm; // uniform in circle
      const lat = centerLat + (r / 111) * Math.cos(angle);
      const lng = centerLng + (r / (111 * Math.cos((centerLat * Math.PI) / 180))) * Math.sin(angle);

      const driver = new Driver({
        name: `Driver ${Date.now()}-${i}`,
        category: cat,
        lat,
        lng,
        online: true,
        zoneId: zoneFromLatLng(lat, lng),
        batchId
      });

      await driver.save();
      created.push(driver);
    }

    res.status(201).json({ drivers: created, batchId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
