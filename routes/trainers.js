
// MEMBER 4: Trainers and BMI calculator
const express = require('express');
const router = express.Router();

// Available trainers
const trainers = [
  { id: 1, name: 'Ahmed Ali', speciality: 'Weight Training' },
  { id: 2, name: 'Mohamed Hassan', speciality: 'Fitness Coach' },
  { id: 3, name: 'Omar Khaled', speciality: 'Cardio Training' },
  { id: 4, name: 'Sara Mohamed', speciality: 'Yoga Trainer' }
];

// GET all trainers
router.get('/', (req, res) => {
  res.json(trainers);
});

// POST BMI calculation
router.post('/bmi', (req, res) => {
  const { weightKg, heightCm } = req.body;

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
