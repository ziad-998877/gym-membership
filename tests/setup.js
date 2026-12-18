// Real MongoDB running in memory, so tests never touch our real database.
// Use in a test file: beforeAll(connect); afterAll(disconnect);
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-secret';

let mongo;

async function connect() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), {
    // The driver loads 'os' with import(), which Jest does not support, so we pass it in
    runtimeAdapters: { os: require('os') },
    serverSelectionTimeoutMS: 10000
  });
  // Wait for the unique indexes, otherwise duplicate checks could run too early
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
}

async function disconnect() {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
}

module.exports = { connect, disconnect };
