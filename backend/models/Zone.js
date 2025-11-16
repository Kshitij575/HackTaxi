const mongoose = require('mongoose');

const MultiplierHistorySchema = new mongoose.Schema(
  {
    at: Date,
    multiplier: Number
  },
  { _id: false }
);

const ZoneSchema = new mongoose.Schema(
  {
    zoneId: { type: String, unique: true },
    A_ema: { type: Number, default: 0 },
    R_ema: { type: Number, default: 0 },
    availability_ratio: { type: Number, default: 1 },
    multiplier: { type: Number, default: 1 },
    lastUpdated: { type: Date, default: Date.now },
    multiplier_history: [MultiplierHistorySchema],
    config: {
      alpha: Number,
      availability_threshold: Number,
      surge_sensitivity: Number,
      surge_cap: Number,
      min_multiplier: Number,
      max_surge: Number,
      rounding_step: Number,
      change_threshold: Number,
      change_window_seconds: Number
    },
    manualOverride: { type: Number, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Zone', ZoneSchema);
