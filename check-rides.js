const mongoose = require('mongoose');
const Ride = require('./backend/models/Ride');
const Driver = require('./backend/models/Driver');

mongoose.connect('mongodb+srv://Mathur:Vedang123@cluster0.voqsb8f.mongodb.net/hacktaxi')
  .then(async () => {
    console.log('Connected to MongoDB\n');
    
    // Check drivers
    const totalDrivers = await Driver.countDocuments({});
    const onlineDrivers = await Driver.countDocuments({ online: true });
    const driversWithZone = await Driver.countDocuments({ zoneId: { $exists: true, $ne: null } });
    
    console.log('=== DRIVERS ===');
    console.log('Total drivers:', totalDrivers);
    console.log('Online drivers:', onlineDrivers);
    console.log('Drivers with zoneId:', driversWithZone);
    
    const sampleDrivers = await Driver.find({}).select('name category online zoneId lat lng').limit(10).lean();
    console.log('\nSample drivers:');
    sampleDrivers.forEach((d, i) => {
      console.log(`  ${i+1}. ${d.name} (${d.category}) - Zone: ${d.zoneId}, Online: ${d.online}, Loc: ${d.lat},${d.lng}`);
    });
    
    // Check rides
    console.log('\n=== RIDES ===');
    const totalRides = await Ride.countDocuments({});
    const requestedRides = await Ride.countDocuments({ status: 'requested' });
    console.log('Total rides:', totalRides);
    console.log('Requested rides:', requestedRides);
    
    const allRides = await Ride.find({}).select('status zoneId category').limit(10).lean();
    console.log('\nSample rides:');
    allRides.forEach((r, i) => {
      console.log(`  ${i+1}. Status: ${r.status}, Zone: ${r.zoneId}, Category: ${r.category}`);
    });
    
    // Check drivers by zone
    console.log('\n=== DRIVERS BY ZONE ===');
    const zones = await Ride.distinct('zoneId');
    for (const zone of zones) {
      const count = await Driver.countDocuments({ zoneId: zone, online: true });
      console.log(`  Zone ${zone}: ${count} online drivers`);
    }
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
