const mongoose = require('mongoose');
const Driver = require('./backend/models/Driver');
const Ride = require('./backend/models/Ride');

mongoose.connect('mongodb+srv://Mathur:Vedang123@cluster0.voqsb8f.mongodb.net/hacktaxi')
  .then(async () => {
    console.log('Connected to MongoDB\n');
    
    // Delete all drivers
    const driverResult = await Driver.deleteMany({});
    console.log(`✓ Deleted ${driverResult.deletedCount} drivers`);
    
    // Delete all rides
    const rideResult = await Ride.deleteMany({});
    console.log(`✓ Deleted ${rideResult.deletedCount} rides`);
    
    console.log('\n✓ Database cleaned up - all test data removed');
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
