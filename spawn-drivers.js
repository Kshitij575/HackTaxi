const axios = require('axios');

const API_BASE = 'http://localhost:4000/api';

async function spawnDrivers() {
  try {
    console.log('Spawning test drivers...\n');
    
    // Spawn drivers in different zones
    const spawnConfigs = [
      // Zone 19.0, 72.8
      { centerLat: 19.0760, centerLng: 72.8777, count: 3, categories: ['hatch', 'sedan', 'suv'] },
      // Zone 15.7, 78.2
      { centerLat: 15.7942, centerLng: 78.2711, count: 2, categories: ['hatch', 'premium'] },
    ];
    
    for (const config of spawnConfigs) {
      try {
        const response = await axios.post(`${API_BASE}/drivers/spawn`, {
          centerLat: config.centerLat,
          centerLng: config.centerLng,
          count: config.count,
          radiusKm: 1
        });
        
        console.log(`✓ Spawned ${response.data.drivers?.length || config.count} drivers in zone (${config.centerLat}, ${config.centerLng})`);
        console.log(`  Batch ID: ${response.data.batchId}`);
      } catch (err) {
        console.error(`✗ Failed to spawn drivers:`, err.response?.data || err.message);
      }
    }
    
    // Verify drivers
    console.log('\nVerifying drivers...\n');
    const driversResponse = await axios.get(`${API_BASE}/drivers`);
    console.log(`Total drivers created: ${driversResponse.data.length}`);
    
    const byZone = {};
    driversResponse.data.forEach(d => {
      byZone[d.zoneId] = (byZone[d.zoneId] || 0) + 1;
    });
    console.log('Drivers by zone:', byZone);
    
    console.log('\nSample drivers:');
    driversResponse.data.slice(0, 5).forEach((d, i) => {
      console.log(`  ${i+1}. ${d.name} (${d.category}) - Zone: ${d.zoneId}, Online: ${d.online}`);
    });
    
    // Check zone metrics with drivers
    console.log('\nChecking zone metrics...\n');
    const zonesResponse = await axios.get(`${API_BASE}/surge/zones`);
    zonesResponse.data.forEach(zone => {
      console.log(`Zone ${zone.zoneId}: ${zone.live_drivers} drivers, ${zone.live_riders} riders`);
    });
    
  } catch (err) {
    console.error('Error:', err.message);
  }
}

spawnDrivers();
