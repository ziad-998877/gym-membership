const express = require('express');
const Attendance = require('../models/Attendance');
const { verifyToken, isAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken); // every attendance route needs a logged-in user

router.post('/check-in', async (req, res) => {
  try {
    res.status(201).json(await Attendance.create({ user: req.user._id }));
  } catch (err) {
    // 11000 = duplicate key: this user already has an open visit
    if (err.code === 11000) return res.status(409).json({ error: 'You are already checked in' });
    throw err;
  }
});

router.post('/check-out', async (req, res) => {
  const visit = await Attendance.findOneAndUpdate(
    { user: req.user._id, checkOut: null },
    { checkOut: new Date() },
    { returnDocument: 'after' }
  );
  if (!visit) return res.status(409).json({ error: 'You are not checked in' });
  res.json(visit);
});

// My last 50 visits, newest first
router.get('/me', async (req, res) => {
  res.json(await Attendance.find({ user: req.user._id }).sort({ checkIn: -1 }).limit(50));
});

// Admin: how many members are inside now, and everyone's last 100 visits
router.get('/', isAdmin, async (req, res) => {
  const [inside, visits] = await Promise.all([
    Attendance.countDocuments({ checkOut: null }),
    Attendance.find().sort({ checkIn: -1 }).limit(100).populate('user', 'name email')
  ]);
  res.json({ inside, visits });
});

module.exports = router;
