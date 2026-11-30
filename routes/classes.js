
// MEMBER 3: Classes schedule and booking
const express = require('express');
const router = express.Router();

// Available gym classes
const classes = [
  { id: 1, name: 'Yoga', time: 'Monday 10:00 AM', capacity: 15 },
  { id: 2, name: 'Boxing', time: 'Tuesday 5:00 PM', capacity: 12 },
  { id: 3, name: 'CrossFit', time: 'Wednesday 6:00 PM', capacity: 10 },
  { id: 4, name: 'Zumba', time: 'Thursday 4:00 PM', capacity: 20 }
];

// Store class bookings
const bookings = [];

// GET all classes
router.get('/', (req, res) => {
  const result = classes.map(c => ({
    ...c,
    spotsLeft: c.capacity - bookings.filter(b => b.classId === c.id).length
  }));

  res.json(result);
});

// POST a booking
router.post('/book', (req, res) => {
  const { email, classId } = req.body;

  const gymClass = classes.find(c => c.id === Number(classId));

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email' });
  }

  if (!gymClass) {
    return res.status(404).json({ error: 'Class not found' });
  }

  const alreadyBooked = bookings.some(
    b => b.classId === gymClass.id && b.email === email.trim().toLowerCase()
  );

  if (alreadyBooked) {
    return res.status(409).json({ error: 'You already booked this class' });
  }

  const spotsLeft = gymClass.capacity -
    bookings.filter(b => b.classId === gymClass.id).length;

  if (spotsLeft <= 0) {
    return res.status(400).json({ error: 'Class is fully booked' });
  }

  bookings.push({
    email: email.trim().toLowerCase(),
    classId: gymClass.id
  });

  res.status(201).json({
    message: `Successfully booked ${gymClass.name}`
  });
});

module.exports = router;
