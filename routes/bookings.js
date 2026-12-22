// MEMBER 3: Booking and cancelling classes
const express = require('express');
const mongoose = require('mongoose');
const Class = require('../models/Class');
const Booking = require('../models/Booking');
const { verifyToken, isAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken); // every booking route needs a logged-in user

const releaseSpot = classId => Class.updateOne({ _id: classId }, { $inc: { booked: -1 } });

router.post('/', async (req, res) => {
  const { classId } = req.body || {};
  if (typeof classId !== 'string' || !mongoose.isValidObjectId(classId)) {
    return res.status(404).json({ error: 'Class not found' });
  }
  const booking = { user: req.user._id, gymClass: classId };
  if (await Booking.exists(booking)) {
    return res.status(409).json({ error: 'You already booked this class' });
  }

  // Check for a free spot and take it in ONE database step,
  // so two members can never both get the last spot
  const gymClass = await Class.findOneAndUpdate(
    { _id: classId, $expr: { $lt: ['$booked', '$capacity'] } },
    { $inc: { booked: 1 } }
  );
  if (!gymClass) {
    return (await Class.exists({ _id: classId }))
      ? res.status(409).json({ error: 'Class is fully booked' })
      : res.status(404).json({ error: 'Class not found' });
  }

  try {
    await Booking.create(booking);
  } catch (err) {
    await releaseSpot(classId); // the booking failed, so give the spot back
    // 11000 = duplicate key: the same user clicked twice quickly
    if (err.code === 11000) return res.status(409).json({ error: 'You already booked this class' });
    throw err;
  }
  res.status(201).json({ message: `Successfully booked ${gymClass.name}` });
});

// My bookings, newest first
router.get('/me', async (req, res) => {
  res.json(await Booking.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate('gymClass', 'name time'));
});

// Admin: the last 100 bookings of all members
router.get('/', isAdmin, async (req, res) => {
  res.json(await Booking.find()
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('gymClass', 'name time')
    .populate('user', 'name email'));
});

// Cancel. Searching by user too means nobody can cancel someone else's booking
router.delete('/:id', async (req, res) => {
  const booking = mongoose.isValidObjectId(req.params.id) &&
    await Booking.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  await releaseSpot(booking.gymClass);
  res.json({ message: 'Booking cancelled' });
});

module.exports = router; 