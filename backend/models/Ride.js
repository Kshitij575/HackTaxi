const mongoose = require('mongoose');

const RideSchema = new mongoose.Schema(
  {
    timestamp_created: { type: Date, default: Date.now },
    ride_id: String,

    origin_lat: Number,
    origin_lng: Number,
    dest_lat: Number,
    dest_lng: Number,
    category: {
      type: String,
      enum: ['hatch', 'sedan', 'suv', 'premium'],
      default: 'hatch'
    },

    distance_km: Number,
    duration_min: Number,

    A_at_request: Number,
    R_at_request: Number,
    A_ema: Number,
    R_ema: Number,
    availability_ratio: Number,
    surge_multiplier_used: Number,

    fare_estimate: Number,
    final_fare: Number,

    assigned_driver_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver' },
    accepted_at: Date,
    started_at: Date,
    ended_at: Date,
    cancellation_fee: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ['requested', 'assigned', 'in_progress', 'completed', 'cancelled'],
      default: 'requested'
    },

    zoneId: String
  },
  { timestamps: true }
);

module.exports = mongoose.model('Ride', RideSchema);
