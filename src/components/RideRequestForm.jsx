import React, { useState } from 'react';

const categories = ['hatch', 'sedan', 'suv', 'premium'];

const RideRequestForm = ({ onSubmit, loading }) => {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [category, setCategory] = useState('hatch');
  const [error, setError] = useState('');

  const parseLatLng = (value) => {
    const [latStr, lngStr] = value.split(',').map((x) => x.trim());
    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
    return { lat, lng };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const o = parseLatLng(origin);
    const d = parseLatLng(destination);
    if (!o || !d) {
      setError('Please enter valid "lat,lng" for origin and destination.');
      return;
    }
    onSubmit({ origin: o, destination: d, category });
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const value = `${latitude.toFixed(5)},${longitude.toFixed(5)}`;
        setOrigin(value);
      },
      () => setError('Unable to fetch current location.')
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 p-4 rounded-xl bg-slate-900/70 border border-slate-700"
    >
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Request a Ride</h2>
        <span className="text-[11px] text-slate-400">
          Format: <code>lat,lng</code>
        </span>
      </div>
      <div className="space-y-1">
        <label className="block text-xs text-slate-300">Origin (lat,lng)</label>
        <div className="flex gap-2">
          <input
            className="flex-1 px-3 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-sm"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="19.0760,72.8777"
          />
          <button
            type="button"
            onClick={useMyLocation}
            className="px-2 text-xs rounded-md bg-slate-700 hover:bg-slate-600"
          >
            Use my location
          </button>
        </div>
      </div>
      <div className="space-y-1">
        <label className="block text-xs text-slate-300">Destination (lat,lng)</label>
        <input
          className="w-full px-3 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-sm"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          placeholder="19.2183,72.9781"
        />
      </div>
      <div className="space-y-1">
        <label className="block text-xs text-slate-300">Category</label>
        <select
          className="w-full px-3 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-sm"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c.toUpperCase()}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full py-1.5 rounded-md bg-amber-500 text-black text-sm font-semibold hover:bg-amber-400 disabled:opacity-50"
      >
        {loading ? 'Requesting…' : 'Request Ride'}
      </button>
    </form>
  );
};

export default RideRequestForm;
