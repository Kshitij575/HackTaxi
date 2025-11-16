import axios from 'axios';
import * as mock from './mockBackend';

const useMock = import.meta.env.VITE_USE_MOCK_BACKEND === 'true';

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api'
});

const api = {
  // DRIVERS
  async addDriver(payload) {
    if (useMock) return mock.addDriver(payload);
    const { data } = await http.post('/drivers', payload);
    return data;
  },
  async getDrivers(batchId = null) {
    if (useMock) return mock.getDrivers();
    const { data } = await http.get('/drivers', { params: batchId ? { batchId } : {} });
    return data;
  },
  async setDriverAvailability(id, online) {
    if (useMock) return mock.setDriverAvailability(id, online);
    const { data } = await http.patch(`/drivers/${id}/availability`, { online });
    return data;
  },
  async spawnDrivers(payload) {
    if (useMock) return mock.spawnDrivers(payload);
    const { data } = await http.post('/drivers/spawn', payload);
    return data;
  },

  // RIDES
  async createRide(payload) {
    if (useMock) return mock.createRide(payload);
    const { data } = await http.post('/rides', payload);
    return data;
  },
  async getRides(params = {}) {
    if (useMock) return mock.getRides(params);
    const { data } = await http.get('/rides', { params });
    return data;
  },
  async getRideById(id) {
    if (useMock) return mock.getRideById(id);
    const { data } = await http.get(`/rides/${id}`);
    return data;
  },
  async autoAssignRide(id) {
    if (useMock) return mock.autoAssignRide(id);
    const { data } = await http.post(`/rides/${id}/auto-assign`);
    return data;
  },
  async assignRideToDriver(id, driverId) {
    if (useMock) return mock.assignRideToDriver(id, driverId);
    const { data } = await http.post(`/rides/${id}/assign`, { driverId });
    return data;
  },
  async startTrip(id) {
    if (useMock) return mock.startTrip(id);
    const { data } = await http.post(`/rides/${id}/start`);
    return data;
  },
  async endTrip(id) {
    if (useMock) return mock.endTrip(id);
    const { data } = await http.post(`/rides/${id}/end`);
    return data;
  },
  async cancelRide(id) {
    if (useMock) return mock.cancelRide(id);
    const { data } = await http.post(`/rides/${id}/cancel`);
    return data;
  },
  async spawnRequests(payload) {
    if (useMock) return mock.spawnRequests(payload);
    const { data } = await http.post('/rides/spawn', payload);
    return data;
  },
  async fastForward(payload) {
    if (useMock) return mock.fastForwardAcceptedAt(payload);
    const { data } = await http.post('/rides/fast-forward', payload);
    return data;
  },

  // BOOKINGS
  async getBookings(params = {}) {
    if (useMock) return mock.getBookingsLog(params);
    const { data } = await http.get('/bookings', { params });
    return data;
  },
  getBookingsCsvUrl() {
    if (useMock) return null; // optional: generate CSV from bookings client-side
    return `${http.defaults.baseURL}/bookings/export`;
  },

  // SURGE
  async getSurgeZones() {
    if (useMock) return mock.getSurgeZones();
    const { data } = await http.get('/surge/zones');
    return data;
  },
  async getSurgeZone(zoneId) {
    if (useMock) return mock.getSurgeZone(zoneId);
    const { data } = await http.get(`/surge/${zoneId}`);
    return data;
  },
  async updateZoneConfig(zoneId, config) {
    if (useMock) return mock.updateSurgeConfig(config);
    const { data } = await http.patch(`/surge/${zoneId}/config`, config);
    return data;
  },
  async updateSurgeConfig(config) {
    if (useMock) return mock.updateSurgeConfig(config);
    const { data } = await http.patch('/surge/config', config);
    return data;
  },
  async manualOverride(zoneId, multiplier) {
    if (useMock) return mock.manualOverride(zoneId, multiplier);
    const { data } = await http.patch(`/surge/${zoneId}/manual-override`, { multiplier });
    return data;
  }
};

export default api;
