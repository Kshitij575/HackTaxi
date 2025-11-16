const express = require('express');
const Driver = require('../models/Driver');
const Ride = require('../models/Ride');
const Zone = require('../models/Zone');

const router = express.Router();

router.post('/reset', async (req, res) => {
  if (process.env.NODE_ENV === 'production') return res.status(403).json({ error: 'Not allowed in production' });
  const token = req.headers['x-admin-reset'] || '';
  if (process.env.ADMIN_RESET_TOKEN && token !== process.env.ADMIN_RESET_TOKEN) return res.status(401).json({ error: 'Invalid token' });
  await Promise.all([Driver.deleteMany({}), Ride.deleteMany({}), Zone.deleteMany({})]);
  return res.json({ ok: true });
});

module.exports = router;