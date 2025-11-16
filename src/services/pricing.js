// Shared surge pricing logic (mirrored in backend/services/pricingEngine.js)

export const defaultSurgeConfig = {
  alpha: 0.3,
  availability_threshold: 1.5,
  surge_sensitivity: 0.5,
  surge_cap: 2.0,
  min_multiplier: 1.0,
  max_surge: 3.0,
  rounding_step: 0.05,
  change_threshold: 0.05,
  change_window_seconds: 30
};

export function roundToStep(value, step) {
  return Math.round(value / step) * step;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function computeEma(current, prevEma, alpha) {
  if (prevEma == null) return current;
  return alpha * current + (1 - alpha) * prevEma;
}

/**
 * computeSurgeMultiplier
 * @param {Object} params
 * @returns {Object} { multiplier, A_ema, R_ema, availability_ratio, updatedAt }
 */
export function computeSurgeMultiplier({
  A,
  R,
  prevState = {},
  config = defaultSurgeConfig,
  now = new Date()
}) {
  const {
    alpha,
    availability_threshold,
    surge_sensitivity,
    surge_cap,
    min_multiplier,
    max_surge,
    rounding_step,
    change_threshold,
    change_window_seconds
  } = { ...defaultSurgeConfig, ...config };

  const prevAema = prevState.A_ema ?? A;
  const prevRema = prevState.R_ema ?? R;
  const prevMult = prevState.multiplier ?? 1.0;
  const prevUpdatedAt = prevState.lastUpdated ? new Date(prevState.lastUpdated) : new Date(0);

  const A_ema = computeEma(A, prevAema, alpha);
  const R_ema = computeEma(R, prevRema, alpha);

  const availability_ratio = A_ema / Math.max(1, R_ema);

  let S = 0;
  if (availability_ratio < availability_threshold) {
    S = (availability_threshold - availability_ratio) * surge_sensitivity;
    S = clamp(S, 0, surge_cap);
  }

  const base_multiplier = 1 + S;
  let newMultiplier = base_multiplier; // T and F = 1.0
  newMultiplier = clamp(newMultiplier, min_multiplier, max_surge);
  newMultiplier = roundToStep(newMultiplier, rounding_step);

  const delta = Math.abs(newMultiplier - prevMult);
  const secondsSinceLast = (now.getTime() - prevUpdatedAt.getTime()) / 1000;

  let finalMultiplier = prevMult;
  if (delta > change_threshold || secondsSinceLast > change_window_seconds) {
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

export function computeFare({
  distance_km,
  duration_min,
  multiplier,
  fareConfig = {}
}) {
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
