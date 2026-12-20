// MEMBER 4: Trainer reviews
const express = require('express');
const mongoose = require('mongoose');
const Trainer = require('../models/Trainer');
const Review = require('../models/Review');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// All reviews of one trainer, newest first
router.get('/trainer/:trainerId', async (req, res) => {
  const { trainerId } = req.params;
  if (!mongoose.isValidObjectId(trainerId)) {
    return res.status(404).json({ error: 'Trainer not found' });
  }
  res.json(await Review.find({ trainer: trainerId })
    .sort({ createdAt: -1 })
    .populate('user', 'name')); // the name only, never the email
});

router.post('/', verifyToken, async (req, res) => {
  const { trainerId, rating, comment } = req.body || {};
  if (typeof trainerId !== 'string' || !mongoose.isValidObjectId(trainerId) ||
      !(await Trainer.exists({ _id: trainerId }))) {
    return res.status(404).json({ error: 'Trainer not found' });
  }

  try {
    // The user comes from the token, so nobody can write a review as someone else
    const review = await Review.create({ trainer: trainerId, user: req.user._id, rating, comment });
    res.status(201).json(review);
  } catch (err) {
    // 11000 = duplicate key, from the unique index in models/Review.js
    if (err.code === 11000) return res.status(409).json({ error: 'You already reviewed this trainer' });
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: 'Rating must be 1 to 5 and the comment 300 characters or less' });
    }
    throw err;
  }
});

// Members can delete their own review, admins can delete any review
router.delete('/:id', verifyToken, async (req, res) => {
  const review = mongoose.isValidObjectId(req.params.id) && await Review.findById(req.params.id);
  if (!review) return res.status(404).json({ error: 'Review not found' });
  if (!review.user.equals(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'You can only delete your own review' });
  }
  await review.deleteOne();
  res.json({ message: 'Review deleted' });
});

module.exports = router;
