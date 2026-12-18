const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

const isText = value => typeof value === 'string' && value.trim() !== '';
const publicUser = user => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt
});

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!isText(name) || !isText(email) || !isText(password)) {
    return res.status(400).json({ error: 'name, email and password are required' });
  }
  if (name.trim().length > 60) {
    return res.status(400).json({ error: 'Name must be 60 characters or less' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ error: 'Please enter a valid email' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  try {
    // role is never taken from the request, so nobody can register as an admin
    await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  } catch (err) {
    // 11000 = MongoDB duplicate key, from the unique index on email
    if (err.code === 11000) return res.status(409).json({ error: 'Email already registered' });
    throw err;
  }
  res.status(201).json({ message: 'Registered successfully' });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  // Text only: an object like {"$ne": null} would be run as a MongoDB operator
  if (!isText(email) || !isText(password)) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.json({ message: 'Login successful', token, user: publicUser(user) });
});

// Profile of the logged-in user
router.get('/me', verifyToken, (req, res) => res.json(publicUser(req.user)));

router.put('/me', verifyToken, async (req, res) => {
  const { name } = req.body || {};
  if (!isText(name) || name.trim().length > 60) {
    return res.status(400).json({ error: 'Name must be 1 to 60 characters' });
  }
  req.user.name = name;
  await req.user.save();
  res.json(publicUser(req.user));
});

module.exports = router;
