import React, { useEffect, useState } from 'react';
import RideRequestForm from '../components/RideRequestForm';
import FareEstimateCard from '../components/FareEstimateCard';
import RideStatus from '../components/RideStatus';
import MapLeaflet from '../components/MapLeaflet';
import api from '../services/api';
import { straightLineRoute } from '../services/routing';

const RiderPage = () => {
  const [currentRide, setCurrentRide] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(false);

  const origin =
    currentRide && {
      lat: currentRide.origin_lat,
      lng: currentRide.origin_lng
    };
  const destination =
    currentRide && {
      lat: currentRide.dest_lat,
      lng: currentRide.dest_lng
    };
  const route = straightLineRoute({ origin, destination });

  const refreshRide = async () => {
    if (!currentRide) return;
    const latest = await api.getRideById(currentRide._id || currentRide.ride_id);
    setCurrentRide(latest);
  };

  const refreshDrivers = async () => {
    const data = await api.getDrivers();
    setDrivers(data);
  };

  useEffect(() => {
    refreshDrivers();
    const i = setInterval(refreshDrivers, 5000);
    return () => clearInterval(i);
  }, []);

  useEffect(() => {
    if (!currentRide) return;
    const i = setInterval(refreshRide, 3000);
    return () => clearInterval(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentRide?._id || currentRide?.ride_id]);

  const handleCreateRide = async ({ origin, destination, category }) => {
    setLoading(true);
    try {
      const ride = await api.createRide({
        origin_lat: origin.lat,
        origin_lng: origin.lng,
        dest_lat: destination.lat,
        dest_lng: destination.lng,
        category
      });
      setCurrentRide(ride);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!currentRide) return;
    await api.cancelRide(currentRide._id || currentRide.ride_id);
    await refreshRide();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <div className="max-w-6xl mx-auto py-4 px-4 lg:px-6 h-[calc(100vh-64px)] flex flex-col gap-4">
        {/* Header */}
        <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-[11px] text-emerald-300 mb-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Rider view · Live pricing & tracking
            </div>
            <h1 className="text-xl font-bold tracking-tight">Book a HackTaxi</h1>
            
          </div>
          {currentRide && (
            <div className="text-right text-xs text-slate-400">
              <div className="text-[10px] uppercase tracking-wide">Current ride</div>
              <div className="font-mono text-[11px] text-slate-200">
                {(currentRide.ride_id || currentRide._id)?.slice?.(-6)}
              </div>
            </div>
          )}
        </header>

        {/* Main layout */}
        <div className="grid md:grid-cols-2 gap-4 flex-1 min-h-0">
          {/* LEFT: Forms + cards */}
          <div className="flex flex-col gap-3 min-h-0">
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md p-3">
              <RideRequestForm onSubmit={handleCreateRide} loading={loading} />
            </div>

            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md p-3 space-y-2">
              <FareEstimateCard ride={currentRide} />
            </div>

            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md p-3">
              <RideStatus ride={currentRide} onCancel={handleCancel} />
            </div>

          
          </div>

          {/* RIGHT: Map */}
          <div className="h-full rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md p-3 flex flex-col">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[10px]">
                  🗺 Live map
                </span>
                <span className="hidden sm:inline">
                  Showing your origin, destination and available drivers.
                </span>
              </div>
              <span className="text-[10px]">
                Drivers online:{' '}
                <span className="font-semibold text-slate-200">{drivers.length}</span>
              </span>
            </div>
            <div className="flex-1 rounded-xl overflow-hidden border border-slate-800/70">
              <MapLeaflet
                origin={origin}
                destination={destination}
                drivers={drivers}
                routePoints={route}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RiderPage;
