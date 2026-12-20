// Fills the database with starting data. Run with: npm run seed
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Trainer = require('./models/Trainer');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');

// M4: the starting trainers (safe to run again, existing trainers are not changed)
async function seedTrainers() {
  const trainers = [
    { name: 'Ahmed Ali', speciality: 'Weight Training', bio: 'Builds strength and muscle.' },
    { name: 'Mohamed Hassan', speciality: 'Fitness Coach', bio: 'Full body fitness for all levels.' },
    { name: 'Omar Khaled', speciality: 'Cardio Training', bio: 'Endurance and weight loss.' },
    { name: 'Sara Mohamed', speciality: 'Yoga Trainer', bio: 'Flexibility and breathing.' }
  ];
  for (const trainer of trainers) {
    await Trainer.updateOne({ name: trainer.name }, { $setOnInsert: trainer }, { upsert: true });
  }
  console.log('Trainers ready');
}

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
  await seedTrainers();
  await seedAdmin();
  // Other members: call your own seed function here
}

seed()
  .catch(err => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
