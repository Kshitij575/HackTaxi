const mongoose = require('mongoose');

mongoose.connect('mongodb+srv://Mathur:Vedang123@cluster0.voqsb8f.mongodb.net/hacktaxi')
  .then(async () => {
    console.log('Connected to MongoDB');
    
    // Get the database connection
    const db = mongoose.connection;
    
    // Drop the collections directly
    try {
      await db.collection('drivers').deleteMany({});
      console.log('✓ Cleared drivers collection');
    } catch (e) {
      console.log('Drivers collection clear:', e.message);
    }
    
    try {
      await db.collection('rides').deleteMany({});
      console.log('✓ Cleared rides collection');
    } catch (e) {
      console.log('Rides collection clear:', e.message);
    }
    
    // Verify
    const drivers = await db.collection('drivers').countDocuments({});
    const rides = await db.collection('rides').countDocuments({});
    
    console.log(`\nVerification:`);
    console.log(`  Drivers in DB: ${drivers}`);
    console.log(`  Rides in DB: ${rides}`);
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
