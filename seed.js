// Fills the database with starting data. Run with: npm run seed
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');

// M1: the admin account (safe to run again, it updates the same user)
async function seedAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are missing, see .env.example');
  }
  await User.findOneAndUpdate(
    { email: ADMIN_EMAIL.trim().toLowerCase() },
    { name: 'Admin', role: 'admin', password: await bcrypt.hash(ADMIN_PASSWORD, 10) },
    { upsert: true }
  );
  console.log('Admin account ready');
}

async function seed() {
  await connectDB();
  await seedAdmin();
  // Other members: call your own seed function here
}

seed()
  .catch(err => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
