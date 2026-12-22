// MEMBER 5: progress tracking (weight and body fat over time)
const express = require('express');
const mongoose = require('mongoose');
const Progress = require('../models/Progress');
const { verifyToken, isAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken); // every progress route needs a logged-in user

// Empty or missing becomes null, anything else must be a real number
const toNumber = value => (value === undefined || value === null || value === '' ? null : Number(value));

router.post('/', async (req, res) => {
  const { weightKg, bodyFat, note, date } = req.body || {};
  const weight = toNumber(weightKg);
  const fat = toNumber(bodyFat);
  if (weight === null || !Number.isFinite(weight) || (fat !== null && !Number.isFinite(fat))) {
    return res.status(400).json({ error: 'Weight is required and must be a number' });
  }
  if (note !== undefined && typeof note !== 'string') {
    return res.status(400).json({ error: 'Note must be text' });
  }
  const when = date ? new Date(date) : new Date();
  if (Number.isNaN(when.getTime()) || when > new Date()) {
    return res.status(400).json({ error: 'Date must be today or earlier' });
  }

  try {
    // The user comes from the token, so nobody can add entries for someone else
    const entry = await Progress.create({ user: req.user._id, weightKg: weight, bodyFat: fat, note, date: when });
    res.status(201).json(entry);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: 'Weight must be 20 to 400 kg, body fat 1 to 75 %, note 200 characters max' });
    }
    throw err;
  }
});

// My entries newest first, plus how much my weight changed since the first one
router.get('/me', async (req, res) => {
  const entries = await Progress.find({ user: req.user._id }).sort({ date: -1 }).limit(100);
  const change = entries.length > 1
    ? Math.round((entries[0].weightKg - entries[entries.length - 1].weightKg) * 10) / 10
    : null;
  res.json({ entries, change });
});

// Members delete their own entries, admins can delete any
router.delete('/:id', async (req, res) => {
  const entry = mongoose.isValidObjectId(req.params.id) && await Progress.findById(req.params.id);
  if (!entry) return res.status(404).json({ error: 'Entry not found' });
  if (!entry.user.equals(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'You can only delete your own entries' });
  }
  await entry.deleteOne();
  res.json({ message: 'Entry deleted' });
});

// Admin: the last 100 entries of all members
router.get('/', isAdmin, async (req, res) => {
  res.json(await Progress.find().sort({ date: -1 }).limit(100).populate('user', 'name email'));
});

module.exports = router;
