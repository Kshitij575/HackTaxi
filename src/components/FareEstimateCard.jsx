import React from 'react';

const FareEstimateCard = ({ ride }) => {
  if (!ride) return null;
  const { distance_km, duration_min, fare_estimate, surge_multiplier_used } = ride;
  const surgeApplied = surge_multiplier_used && surge_multiplier_used > 1.0;

  return (
    <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-700 text-sm space-y-2">
      <h3 className="font-semibold text-base">Fare Estimate</h3>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <div className="text-slate-400">Distance</div>
          <div className="font-mono">
            {distance_km ? distance_km.toFixed(2) : '--'} km
          </div>
        </div>
        <div>
          <div className="text-slate-400">Duration</div>
          <div className="font-mono">
            {duration_min ? duration_min.toFixed(0) : '--'} min
          </div>
        </div>
      </div>
      <div>
        <div className="text-slate-400 text-xs">Estimated Fare</div>
        <div className="text-xl font-bold text-amber-400">
          ₹ {fare_estimate != null ? fare_estimate : '--'}
        </div>
      </div>
      {surgeApplied && (
        <div className="mt-1 text-xs text-amber-300">
          Pricing adjusted due to demand.
        </div>
      )}
    </div>
  );
};

export default FareEstimateCard;
