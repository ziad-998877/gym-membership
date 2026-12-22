// MEMBER 3: Classes schedule (bookings are in routes/bookings.js)
const express = require('express');
const mongoose = require('mongoose');
const Class = require('../models/Class');
const Booking = require('../models/Booking');
const { verifyToken, isAdmin } = require('../middleware/auth');

const router = express.Router();

const publicClass = c => ({
  id: c.id,
  name: c.name,
  time: c.time,
  capacity: c.capacity,
  spotsLeft: c.capacity - c.booked
});

// Take only these fields from the request, so nobody can set "booked" directly
function readFields(body) {
  const fields = {};
  for (const key of ['name', 'time', 'capacity']) {
    if (body?.[key] !== undefined) fields[key] = body[key];
  }
  return fields;
}

// Data that does not match the model is the sender's mistake (400), not a server error
function sendInvalid(err, res) {
  if (err.name !== 'ValidationError' && err.name !== 'CastError') throw err;
  res.status(400).json({ error: 'A name, a time and a capacity from 1 to 500 are required' });
}

// A malformed id can't match any class
router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return res.status(404).json({ error: 'Class not found' });
  next();
});

router.get('/', async (req, res) => {
  res.json((await Class.find().sort({ _id: 1 })).map(publicClass));
});

router.post('/', verifyToken, isAdmin, async (req, res) => {
  try {
    res.status(201).json(publicClass(await Class.create(readFields(req.body))));
  } catch (err) {
    sendInvalid(err, res);
  }
});

router.put('/:id', verifyToken, isAdmin, async (req, res) => {
  const fields = readFields(req.body);
  const filter = { _id: req.params.id };
  // Never shrink a class below the number of people already booked
  if (fields.capacity !== undefined) filter.booked = { $lte: fields.capacity };

  try {
    const updated = await Class.findOneAndUpdate(filter, fields, {
      returnDocument: 'after',
      runValidators: true
    });
    if (updated) return res.json(publicClass(updated));
  } catch (err) {
    return sendInvalid(err, res);
  }

  if (await Class.exists({ _id: req.params.id })) {
    return res.status(409).json({ error: 'More members are already booked than this capacity' });
  }
  res.status(404).json({ error: 'Class not found' });
});

router.delete('/:id', verifyToken, isAdmin, async (req, res) => {
  const deleted = await Class.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Class not found' });
  await Booking.deleteMany({ gymClass: deleted._id });
  res.json({ message: `Deleted ${deleted.name}` });
});

module.exports = router;
