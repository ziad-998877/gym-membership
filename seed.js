// Fills the database with starting data. Run with: npm run seed
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Trainer = require('./models/Trainer');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Plan = require('./models/Plan');
const Class = require('./models/Class');
const Message = require('./models/Message');

// M2: the membership plans (safe to run again, it updates the same plans)
async function seedPlans() {
  const plans = [
    { name: 'Monthly', price: 30, months: 1 },
    { name: 'Quarterly', price: 80, months: 3 },
    { name: 'Yearly', price: 280, months: 12 }
  ];
  for (const plan of plans) {
    await Plan.findOneAndUpdate({ name: plan.name, isActive: true }, plan, { upsert: true });
  }
  console.log('Plans ready');
}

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

// M5: sample contact messages for the admin dashboard (safe to run again, no duplicates)
async function seedMessages() {
  const messages = [
    { name: 'Mona Adel', email: 'mona@example.com', message: 'What are your opening hours on Friday?' },
    { name: 'Youssef Samir', email: 'youssef@example.com', message: 'Do you offer a student discount?' }
  ];
  for (const msg of messages) {
    await Message.updateOne({ email: msg.email, message: msg.message }, { $setOnInsert: msg }, { upsert: true });
  }
  console.log('Messages ready');
}

async function seed() {
  await connectDB();
  await seedTrainers();
  await seedAdmin();
  await seedPlans();
  await seedClasses();
  await seedMessages();
  // Other members: call your own seed function here
}

seed()
  .catch(err => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect()); 
