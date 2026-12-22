// MEMBER 4: Trainers and BMI calculator (reviews are in routes/reviews.js)
const express = require('express');
const mongoose = require('mongoose');
const Trainer = require('../models/Trainer');
const Review = require('../models/Review');
const { verifyToken, isAdmin } = require('../middleware/auth');

const router = express.Router();

// Take only these fields from the request
function readFields(body) {
  const fields = {};
  for (const key of ['name', 'speciality', 'bio']) {
    if (body?.[key] !== undefined) fields[key] = body[key];
  }
  return fields;
}

// Data that does not match the model is the sender's mistake (400), not a server error
function sendInvalid(err, res) {
  if (err.name !== 'ValidationError' && err.name !== 'CastError') throw err;
  res.status(400).json({ error: 'A name and a speciality (60 characters or less) are required' });
}

// A malformed id can't match any trainer
router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'Trainer not found' });
  next();
});

// GET all trainers, each with the average of its reviews
router.get('/', async (req, res) => {
  const [trainers, ratings] = await Promise.all([
    Trainer.find().sort({ _id: 1 }),
    Review.aggregate([
      { $group: { _id: '$trainer', average: { $avg: '$rating' }, count: { $sum: 1 } } }
    ])
  ]);
  res.json(trainers.map(t => {
    const rating = ratings.find(r => r._id.equals(t._id));
    return {
      id: t.id,
      name: t.name,
      speciality: t.speciality,
      bio: t.bio,
      rating: rating ? Number(rating.average.toFixed(1)) : null, // null = no reviews yet
      reviewCount: rating ? rating.count : 0
    };
  }));
});

router.post('/', verifyToken, isAdmin, async (req, res) => {
  try {
    res.status(201).json(await Trainer.create(readFields(req.body)));
  } catch (err) {
    sendInvalid(err, res);
  }
});

router.put('/:id', verifyToken, isAdmin, async (req, res) => {
  try {
    const trainer = await Trainer.findByIdAndUpdate(req.params.id, readFields(req.body), {
      returnDocument: 'after',
      runValidators: true
    });
    if (!trainer) return res.status(404).json({ error: 'Trainer not found' });
    res.json(trainer);
  } catch (err) {
    sendInvalid(err, res);
  }
});

// Deleting a trainer deletes the reviews too
router.delete('/:id', verifyToken, isAdmin, async (req, res) => {
  const trainer = await Trainer.findByIdAndDelete(req.params.id);
  if (!trainer) return res.status(404).json({ error: 'Trainer not found' });
  await Review.deleteMany({ trainer: trainer._id });
  res.json({ message: `Deleted ${trainer.name}` });
});

// POST BMI calculation
router.post('/bmi', (req, res) => {
  const { weightKg, heightCm } = req.body || {};

  if (
    weightKg === undefined ||
    heightCm === undefined ||
    weightKg === '' ||
    heightCm === '' ||
    !Number.isFinite(Number(weightKg)) ||
    !Number.isFinite(Number(heightCm)) ||
    Number(weightKg) <= 0 ||
    Number(heightCm) <= 0
  ) {
    return res.status(400).json({
      error: 'Please enter valid weight and height'
    });
  }

  const weight = Number(weightKg);
  const height = Number(heightCm) / 100;

  const bmi = weight / (height * height);

  let category;

  if (bmi < 18.5) {
    category = 'Underweight';
  } else if (bmi < 25) {
    category = 'Normal';
  } else if (bmi < 30) {
    category = 'Overweight';
  } else {
    category = 'Obese';
  }

  res.json({
    bmi: Number(bmi.toFixed(2)),
    category
  });
});

module.exports = router;
