import React from 'react';

const pretty = {
  requested: 'Requested',
  assigned: 'Driver Assigned',
  in_progress: 'Trip in Progress',
  completed: 'Completed',
  cancelled: 'Cancelled'
};

const colors = {
  requested: 'bg-blue-500/20 text-blue-300 border-blue-400/60',
  assigned: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60',
  in_progress: 'bg-amber-500/20 text-amber-300 border-amber-400/60',
  completed: 'bg-slate-700 text-slate-200 border-slate-500',
  cancelled: 'bg-red-500/20 text-red-300 border-red-400/60'
};

const RideStatus = ({ ride, onCancel }) => {
  if (!ride) return null;
  const status = ride.status || 'requested';

  return (
    <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-700 text-sm space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Ride Status</h3>
        <span
          className={`px-2 py-0.5 rounded-full border text-xs ${colors[status] || ''}`}
        >
          {pretty[status] || status}
        </span>
      </div>
      <div className="text-xs text-slate-400 space-y-1">
        <div>
          Ride ID:{' '}
          <span className="font-mono text-slate-200">{ride.ride_id || ride._id}</span>
        </div>
        {ride.assigned_driver_id && (
          <div>
            Driver ID:{' '}
            <span className="font-mono text-slate-200">
              {ride.assigned_driver_id}
            </span>
          </div>
        )}
      </div>
      {['requested', 'assigned'].includes(status) && (
        <button
          onClick={onCancel}
          className="mt-2 text-xs px-3 py-1 rounded-md bg-red-500 text-black hover:bg-red-400"
        >
          Cancel Ride
        </button>
      )}
    </div>
  );
};

export default RideStatus;
