const express = require('express');
const Ride = require('../models/Ride');

const router = express.Router();

// GET /api/bookings
router.get('/', async (req, res) => {
  const { status, category, search } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (search) {
    filter.$or = [
      { ride_id: new RegExp(search, 'i') },
      { assigned_driver_id: search }
    ];
  }
  const bookings = await Ride.find(filter).sort({ timestamp_created: -1 }).limit(200);
  res.json(bookings);
});

// GET /api/bookings/export
router.get('/export', async (req, res) => {
  const bookings = await Ride.find().sort({ timestamp_created: -1 });

  const headers = [
    'timestamp_created',
    'ride_id',
    'origin_lat',
    'origin_lng',
    'dest_lat',
    'dest_lng',
    'category',
    'distance_km',
    'duration_min',
    'A_at_request',
    'R_at_request',
    'A_ema',
    'R_ema',
    'availability_ratio',
    'surge_multiplier_used',
    'fare_estimate',
    'final_fare',
    'assigned_driver_id',
    'accepted_at',
    'started_at',
    'ended_at',
    'cancellation_fee',
    'status',
    'zoneId'
  ];

  const lines = [headers.join(',')];
  bookings.forEach((b) => {
    const row = headers
      .map((h) => {
        const val = b[h];
        if (val == null) return '';
        if (val instanceof Date) return val.toISOString();
        return String(val).replace(/,/g, ';');
      })
      .join(',');
    lines.push(row);
  });

  const csv = lines.join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="bookings.csv"');
  res.send(csv);
});

module.exports = router;
