const mongoose = require('mongoose');
const Driver = require('./backend/models/Driver');

mongoose.connect('mongodb+srv://Mathur:Vedang123@cluster0.voqsb8f.mongodb.net/hacktaxi')
  .then(async () => {
    console.log('Connected to MongoDB');
    const result = await Driver.deleteMany({});
    console.log(`Deleted ${result.deletedCount} drivers`);
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
