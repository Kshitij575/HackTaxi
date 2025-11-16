// Backend version of surge pricing, mirrors src/services/pricing.js

// HACKATHON-TUNED DEFAULTS (very visible surge)
const defaultConfig = {
  // EMA reacts quickly
  alpha: 0.6,

  // Surge starts even when availability is only slightly tight
  availability_threshold: 1.2,

  // Strong reaction to shortage
  surge_sensitivity: 1.2,

  // Caps for safety
  surge_cap: 3.0,
  min_multiplier: 1.0,
  max_surge: 3.0,

  // Nice cosmetic rounding
  rounding_step: 0.05,

  // Always update when new multiplier is different
  change_threshold: 0.0,

  // Time-based smoothing is basically off
  change_window_seconds: 1
};

function roundToStep(value, step) {
  return Math.round(value / step) * step;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function computeEma(current, prevEma, alpha) {
  if (prevEma == null) return current;
  return alpha * current + (1 - alpha) * prevEma;
}

// NOTE: we IGNORE any per-zone config and just use defaultConfig
function computeSurgeMultiplier({
  A,
  R,
  prevState = {},
  // config is ignored intentionally for hackathon stability
  now = new Date()
}) {
  const merged = { ...defaultConfig };

  // Make sure A and R are valid numbers (no NaN / undefined)
  const safeA = Number.isFinite(A) ? A : 0;
  const safeR = Number.isFinite(R) ? R : 0;

  const prevAemaRaw = prevState.A_ema;
  const prevRemaRaw = prevState.R_ema;
  const prevMultRaw = prevState.multiplier;

  const prevAema = Number.isFinite(prevAemaRaw) ? prevAemaRaw : safeA;
  const prevRema = Number.isFinite(prevRemaRaw) ? prevRemaRaw : safeR;
  const prevMult = Number.isFinite(prevMultRaw) ? prevMultRaw : 1.0;
  const prevUpdatedAt = prevState.lastUpdated ? new Date(prevState.lastUpdated) : new Date(0);

  const A_emaRaw = computeEma(safeA, prevAema, merged.alpha);
  const R_emaRaw = computeEma(safeR, prevRema, merged.alpha);

  const A_ema = Number.isFinite(A_emaRaw) ? A_emaRaw : safeA;
  const R_ema = Number.isFinite(R_emaRaw) ? R_emaRaw : safeR;

  const availability_ratioRaw = A_ema / Math.max(1, R_ema);
  const availability_ratio = Number.isFinite(availability_ratioRaw)
    ? availability_ratioRaw
    : 1;

  let S = 0;
  if (availability_ratio < merged.availability_threshold) {
    S = (merged.availability_threshold - availability_ratio) * merged.surge_sensitivity;
    S = clamp(S, 0, merged.surge_cap);
  }

  const base_multiplier = 1 + S;
  let newMultiplier = base_multiplier;
  newMultiplier = clamp(newMultiplier, merged.min_multiplier, merged.max_surge);
  newMultiplier = roundToStep(newMultiplier, merged.rounding_step);

  const delta = Math.abs(newMultiplier - prevMult);
  const secondsSinceLast = (now.getTime() - prevUpdatedAt.getTime()) / 1000;

  let finalMultiplier = prevMult;

  if (!Number.isFinite(newMultiplier)) {
    finalMultiplier = 1;
  } else if (delta > merged.change_threshold || secondsSinceLast > merged.change_window_seconds) {
    finalMultiplier = newMultiplier;
  }

  return {
    multiplier: finalMultiplier,
    A_ema,
    R_ema,
    availability_ratio,
    lastUpdated: now
  };
}

function computeFare({ distance_km, duration_min, multiplier, fareConfig = {} }) {
  const {
    base_fare = 30,
    per_km = 12,
    per_min = 1,
    min_fare = 50,
    booking_fee = 10
  } = fareConfig;

  const raw =
    (base_fare + per_km * distance_km + per_min * duration_min) * multiplier + booking_fee;

  return Math.max(min_fare, Math.round(raw));
}

module.exports = {
  computeSurgeMultiplier,
  computeFare,
  defaultConfig
};
