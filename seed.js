// Fills the database with starting data. Run with: npm run seed
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Class = require('./models/Class');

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

// M3: the starting classes (safe to run again, existing classes are not changed)
async function seedClasses() {
  const classes = [
    { name: 'Yoga', time: 'Monday 10:00 AM', capacity: 15 },
    { name: 'Boxing', time: 'Tuesday 5:00 PM', capacity: 12 },
    { name: 'CrossFit', time: 'Wednesday 6:00 PM', capacity: 10 },
    { name: 'Zumba', time: 'Thursday 4:00 PM', capacity: 20 }
  ];
  for (const gymClass of classes) {
    await Class.updateOne({ name: gymClass.name }, { $setOnInsert: gymClass }, { upsert: true });
  }
  console.log('Classes ready');
}

async function seed() {
  await connectDB();
  await seedAdmin();
  await seedClasses();
  // Other members: call your own seed function here
}

seed()
  .catch(err => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect()); 
