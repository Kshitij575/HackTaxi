const axios = require('axios');

const API_BASE = 'http://localhost:4000/api';

async function createTestRides() {
  try {
    console.log('Creating test rides...\n');
    
    // Test ride data in different zones with different categories
    const testRides = [
      // Zone 19.0, 72.8 (Mumbai area)
      { origin_lat: 19.0760, origin_lng: 72.8777, dest_lat: 19.1136, dest_lng: 72.8697, category: 'hatch' },
      { origin_lat: 19.0760, origin_lng: 72.8777, dest_lat: 19.1200, dest_lng: 72.8500, category: 'sedan' },
      { origin_lat: 19.0800, origin_lng: 72.8800, dest_lat: 19.1100, dest_lng: 72.9000, category: 'suv' },
      
      // Zone 15.7, 78.0 (Hyderabad area)
      { origin_lat: 15.7942, origin_lng: 78.2711, dest_lat: 15.8100, dest_lng: 78.2850, category: 'hatch' },
      { origin_lat: 15.7942, origin_lng: 78.2711, dest_lat: 15.8000, dest_lng: 78.3000, category: 'premium' },
    ];
    
    for (const rideData of testRides) {
      try {
        const response = await axios.post(`${API_BASE}/rides`, rideData);
        console.log(`✓ Created ride in zone ${response.data.zoneId}: ${rideData.category} - Fare: ₹${response.data.fare_estimate?.toFixed(2)}`);
      } catch (err) {
        console.error(`✗ Failed to create ride:`, err.response?.data || err.message);
      }
    }
    
    // Verify rides in database
    console.log('\nVerifying created rides...\n');
    const ridesResponse = await axios.get(`${API_BASE}/rides`);
    console.log(`Total rides in database: ${ridesResponse.data.length}`);
    
    const byZone = {};
    ridesResponse.data.forEach(r => {
      byZone[r.zoneId] = (byZone[r.zoneId] || 0) + 1;
    });
    console.log('Rides by zone:', byZone);
    
    // Check zone metrics
    console.log('\nChecking zone metrics...\n');
    const zonesResponse = await axios.get(`${API_BASE}/surge/zones`);
    zonesResponse.data.forEach(zone => {
      console.log(`Zone ${zone.zoneId}: ${zone.live_drivers} drivers, ${zone.live_riders} riders`);
    });
    
  } catch (err) {
    console.error('Error:', err.message);
  }
}

createTestRides();
