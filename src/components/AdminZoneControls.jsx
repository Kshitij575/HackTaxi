import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const AdminZoneControls = () => {
  const [zones, setZones] = useState([]);
  const [selectedZone, setSelectedZone] = useState(null);
  const [zoneConfig, setZoneConfig] = useState({
    alpha: '',
    availability_threshold: '',
    surge_sensitivity: '',
    surge_cap: '',
    min_multiplier: '',
    max_surge: '',
    rounding_step: '',
    change_threshold: '',
    change_window_seconds: ''
  });
  const [manualOverride, setManualOverride] = useState('');
  
  // Create zone form
  const [createZoneForm, setCreateZoneForm] = useState({
    lat: 19.076,
    lng: 72.8777,
    alpha: 0.3,
    availability_threshold: 0.5,
    surge_sensitivity: 1.0,
    surge_cap: 2.5,
    min_multiplier: 1.0,
    max_surge: 3.0,
    rounding_step: 0.05,
    change_threshold: 0.1,
    change_window_seconds: 60
  });

  const loadZones = async () => {
    try {
      const data = await api.getSurgeZones();
      console.log('Zones loaded:', data);
      setZones(data);
    } catch (err) {
      console.error('Error loading zones:', err);
    }
  };

  // Initialize selected zone when zones load for the first time
  useEffect(() => {
    loadZones();
    const i = setInterval(loadZones, 4000);
    return () => clearInterval(i);
  }, []);

  // When zones change, refresh the selected zone data (but keep it selected)
  useEffect(() => {
    if (selectedZone && zones.length > 0) {
      const fresh = zones.find((z) => z._id === selectedZone._id || z.zoneId === selectedZone.zoneId);
      if (fresh) {
        setSelectedZone(fresh);
        if (fresh.config) {
          setZoneConfig(fresh.config);
        }
        setManualOverride(fresh.manualOverride || '');
      }
    } else if (!selectedZone && zones.length > 0) {
      setSelectedZone(zones[0]);
    }
  }, [zones]);

  const handleZoneSelect = (zone) => {
    setSelectedZone(zone);
    setZoneConfig(zone.config || {});
    setManualOverride(zone.manualOverride || '');
  };

  const handleCreateZone = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:4000/api/surge/zone/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: Number(createZoneForm.lat),
          lng: Number(createZoneForm.lng)
        })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to create zone: ${response.statusText}`);
      }
      
      const newZone = await response.json();
      console.log('Zone created:', newZone);
      
      // Apply config to the new zone if provided
      const config = {};
      Object.entries(createZoneForm).forEach(([k, v]) => {
        if (k !== 'lat' && k !== 'lng' && v !== '') {
          config[k] = Number(v);
        }
      });
      
      if (Object.keys(config).length > 0) {
        await api.updateZoneConfig(newZone.zoneId || newZone._id, config);
      }
      
      await loadZones();
      alert(`Zone created at ${newZone.zoneId}`);
    } catch (err) {
      console.error('Error creating zone:', err);
      alert(`Error creating zone: ${err.message}`);
    }
  };

  const handleConfigSave = async (e) => {
    e.preventDefault();
    if (!selectedZone) return;
    const cleaned = {};
    Object.entries(zoneConfig).forEach(([k, v]) => {
      if (v !== '' && v != null) cleaned[k] = Number(v);
    });
    await api.updateZoneConfig(selectedZone.zoneId || selectedZone._id, cleaned);
    await loadZones();
  };

  const handleManualOverride = async (e) => {
    e.preventDefault();
    if (!selectedZone) return;
    const value = manualOverride === '' ? null : Number(manualOverride);
    await api.manualOverride(selectedZone.zoneId || selectedZone._id, value);
    await loadZones();
  };

  const zone = selectedZone;
  const history = (zone?.multiplier_history || []).map((h) => ({
    time: new Date(h.at || h.time).toLocaleTimeString(),
    multiplier: h.multiplier
  }));

  return (
    <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-700 text-xs space-y-3">
      {/* Create Zone Section */}
      <div className="p-2 bg-slate-800/40 rounded-md border border-slate-700 space-y-2">
        <div className="font-semibold text-xs text-slate-300">Create New Zone</div>
        <form onSubmit={handleCreateZone} className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-0.5">
              <label className="text-[9px] text-slate-400">Latitude</label>
              <input
                type="number"
                step="0.001"
                className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600 text-[10px]"
                value={createZoneForm.lat}
                onChange={(e) => setCreateZoneForm({ ...createZoneForm, lat: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[9px] text-slate-400">Longitude</label>
              <input
                type="number"
                step="0.001"
                className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600 text-[10px]"
                value={createZoneForm.lng}
                onChange={(e) => setCreateZoneForm({ ...createZoneForm, lng: e.target.value })}
              />
            </div>
          </div>
          
          <div className="text-[9px] text-slate-400 font-semibold">Default Config (optional)</div>
          <div className="grid grid-cols-3 gap-2">
            {['alpha', 'availability_threshold', 'surge_sensitivity', 'surge_cap', 'min_multiplier', 'max_surge'].map((key) => (
              <div key={key} className="flex flex-col gap-0.5">
                <label className="text-[9px] text-slate-400">{key.replace(/_/g, ' ')}</label>
                <input
                  type="number"
                  step="0.01"
                  className="px-1.5 py-0.5 rounded-md bg-slate-800 border border-slate-600 text-[9px]"
                  value={createZoneForm[key]}
                  onChange={(e) => setCreateZoneForm({ ...createZoneForm, [key]: e.target.value })}
                />
              </div>
            ))}
          </div>
          
          <button
            type="submit"
            className="w-full py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs"
          >
            Create Zone
          </button>
        </form>
      </div>

      {/* Zone Selector */}
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-sm">Manage Zone</h3>
        <select
            className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600 text-xs flex-1"
            value={zone?.zoneId || zone?._id || ''}
            onChange={(e) => {
              const val = e.target.value;
              const z = zones.find((z) => z.zoneId === val || z._id === val);
              if (z) handleZoneSelect(z);
            }}
          >
            <option value="">Select zone...</option>
            {zones.map((z) => (
              <option key={z._id || z.zoneId} value={z.zoneId || z._id}>
                {z.zoneId} (D:{z.live_drivers} R:{z.live_riders})
              </option>
            ))}
          </select>
        </div>

      {zone && (
        <>
          {/* Live metrics */}
          <div className="grid grid-cols-4 gap-2 text-[10px]">
            <div className="p-2 rounded bg-emerald-900/40 border border-emerald-700 space-y-1">
              <div className="text-emerald-400 font-semibold">Online Drivers</div>
              <div className="text-lg font-bold">{zone.live_drivers}</div>
            </div>
            <div className="p-2 rounded bg-blue-900/40 border border-blue-700 space-y-1">
              <div className="text-blue-400 font-semibold">Pending Riders</div>
              <div className="text-lg font-bold">{zone.live_riders}</div>
            </div>
            <div className="p-2 rounded bg-amber-900/40 border border-amber-700 space-y-1">
              <div className="text-amber-400 font-semibold">Availability Ratio</div>
              <div className="font-mono text-sm">{zone.availability_ratio?.toFixed(2) ?? '--'}</div>
            </div>
            <div className="p-2 rounded bg-amber-900/40 border border-amber-700 space-y-1">
              <div className="text-amber-400 font-semibold">Surge Multiplier</div>
              <div className="text-lg font-bold">×{zone.multiplier?.toFixed(2) ?? '1.00'}</div>
            </div>
          </div>

          {/* EMA values */}
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div className="p-2 rounded bg-slate-800/60 space-y-1">
              <div className="text-slate-400">A_ema (Drivers EMA)</div>
              <div className="font-mono">{zone.A_ema?.toFixed(2) ?? '--'}</div>
            </div>
            <div className="p-2 rounded bg-slate-800/60 space-y-1">
              <div className="text-slate-400">R_ema (Riders EMA)</div>
              <div className="font-mono">{zone.R_ema?.toFixed(2) ?? '--'}</div>
            </div>
            <div className="p-2 rounded bg-slate-800/60 space-y-1">
              <div className="text-slate-400">Last Updated</div>
              <div className="font-mono">
                {zone.lastUpdated ? new Date(zone.lastUpdated).toLocaleTimeString() : '--'}
              </div>
            </div>
            <div className="p-2 rounded bg-slate-800/60 space-y-1">
              <div className="text-slate-400">Manual Override</div>
              <div className="font-mono text-amber-300">
                {zone.manualOverride ? `×${zone.manualOverride.toFixed(2)}` : 'None'}
              </div>
            </div>
          </div>

          {/* Multiplier history chart */}
          <div className="h-32 bg-slate-800/60 rounded-md p-1 border border-slate-700">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <XAxis dataKey="time" tick={{ fontSize: 8 }} />
                <YAxis tick={{ fontSize: 8 }} domain={[0.5, 'auto']} />
                <Tooltip />
                <Line type="monotone" dataKey="multiplier" stroke="#fbbf24" dot={false} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Zone-specific config */}
          <form className="space-y-2 p-2 bg-slate-800/40 rounded-md border border-slate-700" onSubmit={handleConfigSave}>
            <div className="font-semibold text-xs text-slate-300">Zone Configuration</div>
            <div className="grid grid-cols-2 gap-2">
              {Object.keys(zoneConfig).map((key) => (
                <div key={key} className="flex flex-col gap-0.5">
                  <label className="text-[9px] text-slate-400">
                    {key.replace(/_/g, ' ')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600 text-[10px]"
                    value={zoneConfig[key] ?? ''}
                    onChange={(e) =>
                      setZoneConfig((c) => ({
                        ...c,
                        [key]: e.target.value
                      }))
                    }
                    placeholder="default"
                  />
                </div>
              ))}
            </div>
            <button
              type="submit"
              className="w-full py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs"
            >
              Save Zone Config
            </button>
          </form>

          {/* Manual override */}
          <form className="space-y-1 p-2 bg-slate-800/40 rounded-md border border-slate-700" onSubmit={handleManualOverride}>
            <label className="text-[9px] text-slate-400 font-semibold">
              Manual Surge Override (leave empty to remove)
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.05"
                className="flex-1 px-2 py-1 rounded-md bg-slate-800 border border-slate-600 text-xs"
                value={manualOverride}
                onChange={(e) => setManualOverride(e.target.value)}
                placeholder="e.g. 2.5"
              />
              <button
                type="submit"
                className="px-3 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
              >
                Apply
              </button>
            </div>
          </form>
        </>
      )}

      {zones.length === 0 && (
        <div className="text-slate-500 text-center py-2">No zones created yet. Use "Create New Zone" above or spawn drivers/riders.</div>
      )}
    </div>
  );
};

export default AdminZoneControls;
