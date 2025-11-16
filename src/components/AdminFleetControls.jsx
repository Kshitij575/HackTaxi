import React, { useEffect, useState } from 'react';
import api from '../services/api';

const AdminFleetControls = ({ onDriversChange, onBatchChange }) => {
  const [drivers, setDrivers] = useState([]);
  const [form, setForm] = useState({
    name: '',
    category: 'hatch',
    lat: '',
    lng: ''
  });

  const [spawnForm, setSpawnForm] = useState({
    count: 3,
    centerLat: 19.076,
    centerLng: 72.8777,
    radiusKm: 3,
    category: 'random' // changed from 'hatch' to 'random'
  });

  const loadDrivers = async () => {
    const data = await api.getDrivers(null); // Get all drivers initially, will be filtered by parent
    setDrivers(data);
    if (onDriversChange) onDriversChange(data);
  };

  useEffect(() => {
    loadDrivers();
  }, []);

  const handleAddDriver = async (e) => {
    e.preventDefault();
    if (!form.lat || !form.lng) return;

    const lat = parseFloat(form.lat);
    const lng = parseFloat(form.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;

    await api.addDriver({
      name: form.name || `Driver ${drivers.length + 1}`,
      category: form.category,
      lat,
      lng
    });

    setForm((f) => ({
      ...f,
      name: '',
      lat: '',
      lng: ''
    }));

    await loadDrivers();
  };

  const toggleAvailability = async (id, online) => {
    await api.setDriverAvailability(id, !online);
    await loadDrivers();
  };

  const handleSpawn = async (e) => {
    e.preventDefault();

    const response = await api.spawnDrivers({
      count: Number(spawnForm.count),
      centerLat: Number(spawnForm.centerLat),
      centerLng: Number(spawnForm.centerLng),
      radiusKm: Number(spawnForm.radiusKm),
      category: spawnForm.category
    });

    // Pass batchId back to parent (AdminPage)
    if (onBatchChange && response.batchId) {
      onBatchChange(response.batchId);
    }

    await loadDrivers();
  };

  return (
    <div className="space-y-4">
      {/* Manual add driver */}
      <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-700">
        <h3 className="font-semibold text-sm mb-2">Add Driver</h3>
        <form className="grid grid-cols-2 gap-2 text-xs" onSubmit={handleAddDriver}>
          <input
            className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600"
            placeholder="Name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <select
            className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600"
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
          >
            <option value="hatch">HATCH</option>
            <option value="sedan">SEDAN</option>
            <option value="suv">SUV</option>
            <option value="premium">PREMIUM</option>
          </select>
          <input
            className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600"
            placeholder="Lat"
            value={form.lat}
            onChange={(e) => setForm((f) => ({ ...f, lat: e.target.value }))}
          />
          <input
            className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600"
            placeholder="Lng"
            value={form.lng}
            onChange={(e) => setForm((f) => ({ ...f, lng: e.target.value }))}
          />
          <button
            type="submit"
            className="col-span-2 py-1 rounded-md bg-emerald-500 text-black font-semibold"
          >
            Add Driver
          </button>
        </form>
      </div>

      {/* Spawn demo drivers */}
      <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-700">
        <h3 className="font-semibold text-sm mb-2">Spawn Demo Drivers</h3>
        <form className="grid grid-cols-2 gap-2 text-xs" onSubmit={handleSpawn}>
          <input
            className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600"
            placeholder="Count"
            type="number"
            value={spawnForm.count}
            onChange={(e) =>
              setSpawnForm((f) => ({
                ...f,
                count: e.target.value
              }))
            }
          />
          <input
            className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600"
            placeholder="Radius km"
            type="number"
            value={spawnForm.radiusKm}
            onChange={(e) =>
              setSpawnForm((f) => ({
                ...f,
                radiusKm: e.target.value
              }))
            }
          />
          <input
            className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600"
            placeholder="Center lat"
            value={spawnForm.centerLat}
            onChange={(e) =>
              setSpawnForm((f) => ({
                ...f,
                centerLat: e.target.value
              }))
            }
          />
          <input
            className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600"
            placeholder="Center lng"
            value={spawnForm.centerLng}
            onChange={(e) =>
              setSpawnForm((f) => ({
                ...f,
                centerLng: e.target.value
              }))
            }
          />
          {/* Category field */}
          <select
            className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600 col-span-2"
            value={spawnForm.category}
            onChange={(e) =>
              setSpawnForm((f) => ({
                ...f,
                category: e.target.value
              }))
            }
          >
            <option value="random">Random</option>
            <option value="hatch">HATCH</option>
            <option value="sedan">SEDAN</option>
            <option value="suv">SUV</option>
            <option value="premium">PREMIUM</option>
          </select>

          <button
            type="submit"
            className="col-span-2 py-1 rounded-md bg-emerald-500 text-black font-semibold"
          >
            Spawn Drivers
          </button>
        </form>
      </div>

      {/* Driver list */}
      <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-700 text-xs">
        <h3 className="font-semibold text-sm mb-2">Drivers ({drivers.length})</h3>
        <div className="max-h-64 overflow-auto space-y-1">
          {drivers.map((d) => (
            <div
              key={d._id}
              className="flex flex-col gap-1 bg-slate-800/70 rounded-md px-2 py-1.5 border border-slate-700"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">{d.name}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  d.currentRideId 
                    ? 'bg-orange-500 text-black' 
                    : d.online 
                    ? 'bg-emerald-500 text-black' 
                    : 'bg-slate-600 text-slate-100'
                }`}>
                  {d.currentRideId ? 'OCCUPIED' : d.online ? 'AVAILABLE' : 'OFFLINE'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-400">
                <span>Category: <span className="text-slate-200 font-semibold uppercase">{d.category}</span></span>
                <span>Zone: <span className="text-slate-200 font-semibold">{d.zoneId || 'N/A'}</span></span>
                <span>Lat: <span className="text-slate-200">{Number(d.lat).toFixed(4)}</span></span>
                <span>Lng: <span className="text-slate-200">{Number(d.lng).toFixed(4)}</span></span>
              </div>
              <div className="flex gap-1">
                <button
                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold flex-1 ${
                    d.online ? 'bg-red-600/50 hover:bg-red-600' : 'bg-emerald-600/50 hover:bg-emerald-600'
                  }`}
                  onClick={() => toggleAvailability(d._id, d.online)}
                >
                  {d.online ? 'Go Offline' : 'Go Online'}
                </button>
              </div>
            </div>
          ))}
          {drivers.length === 0 && (
            <div className="text-[11px] text-slate-500">No drivers spawned yet.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminFleetControls;
