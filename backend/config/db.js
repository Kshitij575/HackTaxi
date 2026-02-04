const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let memoryServer;

async function connectDB() {
  try {
    const uri = process.env.MONGO_URI || "mongodb+srv://sharmakshitij575:1OnSiXB16Jhzak4Y@cluster0.aupzzzb.mongodb.net/?appName=Cluster0";
    if (uri) {
      await mongoose.connect(uri);
      console.log('Connected to MongoDB:', uri);
      return;
    }

    // Fallback: in-memory MongoDB
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.log('Connected to in-memory MongoDB');
  } catch (err) {
    console.error('Mongo connection error:', err);
    process.exit(1);
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}

module.exports = { connectDB, disconnectDB };
