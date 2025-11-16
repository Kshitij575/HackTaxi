const mongoose = require('mongoose');

const DriverSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, enum: ['hatch', 'sedan', 'suv', 'premium'], default: 'hatch' },
    lat: Number,
    lng: Number,
    zoneId: { type: String, index: true },
    online: { type: Boolean, default: true },
    batchId: { type: String, index: true },
    currentRideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Driver', DriverSchema);
