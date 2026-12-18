const mongoose = require('mongoose');

// Opens the one shared connection that every model uses
function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) throw new Error('MONGO_URI is missing, see .env.example');
  return mongoose.connect(uri);
}

module.exports = connectDB;
