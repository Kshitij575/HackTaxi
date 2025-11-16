import React, { useEffect, useState } from 'react';
import api from '../services/api';

const BookingsTable = () => {
  const [bookings, setBookings] = useState([]);
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    search: ''
  });

  const load = async () => {
    const data = await api.getBookings({
      status: filters.status || undefined,
      category: filters.category || undefined,
      search: filters.search || undefined
    });
    setBookings(data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleFilterChange = (field, value) => {
    setFilters((f) => ({ ...f, [field]: value }));
  };

  const handleApply = (e) => {
    e.preventDefault();
    load();
  };

  const csvUrl = api.getBookingsCsvUrl();

  return (
    <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-700 text-xs space-y-2">
      <div className="flex justify-between items-center gap-2">
        <h3 className="font-semibold text-sm">Bookings / Analytics</h3>
        {csvUrl && (
          <a
            href={csvUrl}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1 rounded-md bg-slate-700 hover:bg-slate-600 text-xs"
          >
            Export CSV
          </a>
        )}
      </div>
      <form className="grid grid-cols-4 gap-2" onSubmit={handleApply}>
        <select
          className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600"
          value={filters.status}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="requested">requested</option>
          <option value="assigned">assigned</option>
          <option value="in_progress">in_progress</option>
          <option value="completed">completed</option>
          <option value="cancelled">cancelled</option>
        </select>
        <select
          className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600"
          value={filters.category}
          onChange={(e) => handleFilterChange('category', e.target.value)}
        >
          <option value="">All categories</option>
          <option value="hatch">hatch</option>
          <option value="sedan">sedan</option>
          <option value="suv">suv</option>
          <option value="premium">premium</option>
        </select>
        <input
          className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600"
          placeholder="Search ride / driver id"
          value={filters.search}
          onChange={(e) => handleFilterChange('search', e.target.value)}
        />
        <button
          type="submit"
          className="px-3 py-1 rounded-md bg-amber-500 text-black font-semibold"
        >
          Apply
        </button>
      </form>

      <div className="overflow-auto max-h-64">
        <table className="min-w-full text-[11px]">
          <thead className="bg-slate-800 sticky top-0">
            <tr>
              <th className="px-2 py-1 text-left">Time</th>
              <th className="px-2 py-1 text-left">Ride</th>
              <th className="px-2 py-1 text-left">Cat</th>
              <th className="px-2 py-1 text-left">Status</th>
              <th className="px-2 py-1 text-left">Dist (km)</th>
              <th className="px-2 py-1 text-left">Dur (min)</th>
              <th className="px-2 py-1 text-left">A/R</th>
              <th className="px-2 py-1 text-left">Mult</th>
              <th className="px-2 py-1 text-left">Est fare</th>
              <th className="px-2 py-1 text-left">Final</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b._id} className="border-t border-slate-800">
                <td className="px-2 py-1">
                  {b.timestamp_created
                    ? new Date(b.timestamp_created).toLocaleTimeString()
                    : ''}
                </td>
                <td className="px-2 py-1 font-mono">{b.ride_id}</td>
                <td className="px-2 py-1">{b.category}</td>
                <td className="px-2 py-1">{b.status}</td>
                <td className="px-2 py-1">{b.distance_km?.toFixed(2)}</td>
                <td className="px-2 py-1">{b.duration_min?.toFixed(0)}</td>
                <td className="px-2 py-1">
                  {b.A_at_request}/{b.R_at_request}
                </td>
                <td className="px-2 py-1">
                  {b.surge_multiplier_used?.toFixed(2)}
                </td>
                <td className="px-2 py-1">₹{b.fare_estimate}</td>
                <td className="px-2 py-1">₹{b.final_fare ?? '-'}</td>
              </tr>
            ))}
            {bookings.length === 0 && (
              <tr>
                <td colSpan={10} className="px-2 py-3 text-center text-slate-500">
                  No bookings yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BookingsTable;
