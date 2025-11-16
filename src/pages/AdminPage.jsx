import React, { useEffect, useState } from 'react';
import AdminFleetControls from '../components/AdminFleetControls';
import AdminZoneControls from '../components/AdminZoneControls';
import BookingsTable from '../components/BookingsTable';
import BookingReplay from '../components/BookingReplay';
import MapLeaflet from '../components/MapLeaflet';
import api from '../services/api';
import { straightLineRoute } from '../services/routing';

const AdminPage = () => {
  const [allDrivers, setAllDrivers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [currentBatchId, setCurrentBatchId] = useState(null);
  const [pendingRides, setPendingRides] = useState([]);
  const [allRides, setAllRides] = useState([]);
  const [selectedRide, setSelectedRide] = useState(null);

  const loadRides = async () => {
    const pending = await api.getRides({ status: 'requested' });
    const all = await api.getRides();
    setPendingRides(pending);
    setAllRides(all);
  };

  const loadDrivers = async () => {
    const d = await api.getDrivers(currentBatchId);
    setAllDrivers(d);
  };

  useEffect(() => {
    loadRides();
    loadDrivers();
    const i = setInterval(() => {
      loadRides();
      loadDrivers();
    }, 4000);
    return () => clearInterval(i);
  }, [currentBatchId]);

  // Filter drivers to show only current batch
  useEffect(() => {
    if (currentBatchId) {
      setDrivers(allDrivers.filter((d) => d.batchId === currentBatchId));
    } else {
      setDrivers(allDrivers);
    }
  }, [allDrivers, currentBatchId]);

  const handleAutoAssign = async (id) => {
    await api.autoAssignRide(id);
    await loadRides();
  };

  const handleManualAssign = async (rideId, driverId) => {
    await api.assignRideToDriver(rideId, driverId);
    await loadRides();
  };

  const handleStart = async (id) => {
    await api.startTrip(id);
    await loadRides();
  };

  const handleEnd = async (id) => {
    await api.endTrip(id);
    await loadRides();
  };

  const handleGenerateRequests = async () => {
    if (!drivers.length) {
      alert('Spawn some drivers first for a better demo.');
    }
    const center = drivers[0] || { lat: 19.076, lng: 72.8777 };
    await api.spawnRequests({
      count: 5,
      centerLat: center.lat,
      centerLng: center.lng,
      radiusKm: 3
    });
    await loadRides();
  };

  const handleFastForward = async () => {
    await api.fastForward({ minutes: 30 });
    await loadRides();
  };

  const replayRoute = selectedRide
    ? straightLineRoute({
        origin: { lat: selectedRide.origin_lat, lng: selectedRide.origin_lng },
        destination: { lat: selectedRide.dest_lat, lng: selectedRide.dest_lng }
      })
    : [];

  // Simple stats (UI only)
  const totalDrivers = allDrivers.length;
  const onlineDrivers = allDrivers.filter((d) => d.online).length;
  const activeRides = allRides.filter(
    (r) => r.status === 'assigned' || r.status === 'in_progress'
  ).length;
  const completedRides = allRides.filter((r) => r.status === 'completed').length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <div className="max-w-7xl mx-auto py-4 px-4 lg:px-6 space-y-4">
        {/* Header */}
        <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-[11px] text-emerald-300 mb-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Fleet & Surge Simulation
            </div>
            <h1 className="text-2xl font-bold tracking-tight">HackTaxi Admin</h1>
            <p className="text-xs text-slate-400 mt-1">
              Manage drivers, assign rides, tune surge pricing, and replay bookings for judges.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 justify-start md:justify-end">
            <button
              onClick={handleGenerateRequests}
              className="px-3 py-1.5 rounded-lg bg-amber-400/90 hover:bg-amber-300 text-black text-xs font-semibold shadow-sm transition transform hover:-translate-y-0.5"
            >
              ⚡ Generate 5 ride requests
            </button>
            <button
              onClick={handleFastForward}
              className="px-3 py-1.5 rounded-lg bg-purple-500/90 hover:bg-purple-400 text-white text-xs font-semibold shadow-sm transition transform hover:-translate-y-0.5"
            >
              ⏩ Fast-forward 30 minutes
            </button>
          </div>
        </header>

        {/* Stats row (UI-only, uses existing state) */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 shadow-sm">
            <div className="text-[10px] uppercase tracking-wide text-slate-400">
              Online drivers
            </div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-lg font-semibold">{onlineDrivers}</span>
              <span className="text-[11px] text-slate-500">
                / {totalDrivers || 0}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 shadow-sm">
            <div className="text-[10px] uppercase tracking-wide text-slate-400">
              Pending requests
            </div>
            <div className="mt-1 text-lg font-semibold">
              {pendingRides.length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 shadow-sm">
            <div className="text-[10px] uppercase tracking-wide text-slate-400">
              Active rides
            </div>
            <div className="mt-1 text-lg font-semibold">
              {activeRides}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 shadow-sm">
            <div className="text-[10px] uppercase tracking-wide text-slate-400">
              Completed rides
            </div>
            <div className="mt-1 text-lg font-semibold">
              {completedRides}
            </div>
          </div>
        </section>

        {/* Main 3-column layout */}
        <div className="grid lg:grid-cols-3 gap-4 h-[calc(100vh-180px)]">
          {/* LEFT COLUMN */}
          <div className="space-y-4 overflow-y-auto pr-1">
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md p-3">
              <AdminFleetControls
                onDriversChange={setAllDrivers}
                onBatchChange={setCurrentBatchId}
              />
            </div>

            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md p-3">
              <AdminZoneControls />
            </div>

            <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs space-y-2 shadow-md">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <span>Demo Controls</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[10px] text-slate-300 border border-slate-700">
                  Hackathon helpers
                </span>
              </h3>
              <div className="flex flex-col gap-2">
                <button
                  onClick={handleGenerateRequests}
                  className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-black text-xs font-semibold transition"
                >
                  Generate 5 ride requests (surge test)
                </button>
                <button
                  onClick={handleFastForward}
                  className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-semibold transition"
                >
                  Fast-forward accepted timestamps (30 min)
                </button>
              </div>
              <p className="text-[10px] text-slate-500">
                Use these buttons while presenting to instantly show demand spikes and time-based pricing effects.
              </p>
            </div>
          </div>

          {/* MIDDLE COLUMN */}
          <div className="space-y-3 overflow-y-auto px-1">
            <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs space-y-2 shadow-md">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">Pending Ride Requests</h3>
                <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[10px] text-slate-300">
                  {pendingRides.length} pending
                </span>
              </div>
              <div className="space-y-1 max-h-64 overflow-auto">
                {pendingRides.map((r) => (
                  <div
                    key={r._id}
                    className="border border-slate-700 rounded-lg px-2 py-1 flex flex-col gap-1 bg-slate-900/60 hover:bg-slate-800/80 transition cursor-default"
                  >
                    <div className="flex justify-between items-center">
                      <div className="font-mono text-[11px] text-slate-200">
                        {r.ride_id || r._id}
                      </div>
                      <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full border border-blue-400/60">
                        {r.category}
                      </span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>
                        {r.origin_lat.toFixed(3)},{r.origin_lng.toFixed(3)}
                      </span>
                      <span>→</span>
                      <span>
                        {r.dest_lat.toFixed(3)},{r.dest_lng.toFixed(3)}
                      </span>
                    </div>
                    <div className="flex gap-1 flex-wrap mt-1">
                      <button
                        className="px-2 py-0.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black text-[10px] transition"
                        onClick={() => handleAutoAssign(r._id)}
                      >
                        Auto-assign nearest
                      </button>
                      <select
                        className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-600 text-[10px]"
                        onChange={(e) =>
                          e.target.value &&
                          handleManualAssign(r._id, e.target.value)
                        }
                      >
                        <option value="">Assign driver…</option>
                        {drivers.map((d) => (
                          <option key={d._id} value={d._id}>
                            {d.name} ({d.category})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
                {pendingRides.length === 0 && (
                  <div className="text-[11px] text-slate-500">
                    No pending rides.
                  </div>
                )}
              </div>
            </div>

            <BookingsTable />
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-3 overflow-y-auto pl-1">
            <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs space-y-2 shadow-md">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">Rides Map / Control</h3>
                {selectedRide && (
                  <span className="text-[10px] text-slate-400">
                    Selected:{' '}
                    <span className="font-mono text-slate-200">
                      {(selectedRide.ride_id || selectedRide._id)?.slice?.(-6)}
                    </span>
                  </span>
                )}
              </div>
              <div className="h-56 rounded-xl overflow-hidden border border-slate-800/80">
                <MapLeaflet
                  origin={
                    selectedRide && {
                      lat: selectedRide.origin_lat,
                      lng: selectedRide.origin_lng
                    }
                  }
                  destination={
                    selectedRide && {
                      lat: selectedRide.dest_lat,
                      lng: selectedRide.dest_lng
                    }
                  }
                  drivers={drivers}
                  routePoints={replayRoute}
                />
              </div>
              <div className="space-y-1 max-h-40 overflow-auto">
                {allRides.map((r) => (
                  <div
                    key={r._id}
                    className={`flex items-center justify-between px-2 py-1 rounded-md border cursor-pointer transition ${
                      selectedRide && selectedRide._id === r._id
                        ? 'border-amber-400 bg-slate-800'
                        : 'border-slate-700 bg-slate-900/40 hover:bg-slate-800/60'
                    }`}
                    onClick={() => setSelectedRide(r)}
                  >
                    <div className="flex flex-col">
                      <span className="font-mono text-[11px]">
                        {r.ride_id || r._id}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {r.status} · ₹{r.fare_estimate}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <button
                        className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-[10px] transition"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStart(r._id);
                        }}
                      >
                        Start
                      </button>
                      <button
                        className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-[10px] transition"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEnd(r._id);
                        }}
                      >
                        End
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md p-3">
              <BookingReplay ride={selectedRide} drivers={drivers} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPage;
