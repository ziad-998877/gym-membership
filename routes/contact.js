// MEMBER 5: contact messages
const express = require('express');
const mongoose = require('mongoose');
const Message = require('../models/Message');
const { verifyToken, isAdmin } = require('../middleware/auth');

const router = express.Router();

const isText = value => typeof value === 'string' && value.trim() !== '';

// Anyone can send a message, no login needed
router.post('/', async (req, res) => {
  const { name, email, message } = req.body || {};
  // Text only: an object like {"$ne": null} must never reach the database
  if (!isText(name) || !isText(email) || !isText(message)) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ error: 'Please enter a valid email' });
  }
  try {
    await Message.create({ name, email, message });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: 'Name is 60 characters max and the message 1000 max' });
    }
    throw err;
  }
  res.status(201).json({ message: 'Thanks! We got your message.' });
});

// Everything below is for admins only, messages hold people's emails
router.use(verifyToken, isAdmin);

// All messages, newest first
router.get('/', async (req, res) => {
  res.json(await Message.find().sort({ createdAt: -1 }));
});

router.get('/stats', async (req, res) => {
  const [messages, unread] = await Promise.all([
    Message.countDocuments(),
    Message.countDocuments({ isRead: false })
  ]);
  res.json({ messages, unread });
});

// Mark a message read (or unread again with { "isRead": false })
router.patch('/:id/read', async (req, res) => {
  const isRead = req.body?.isRead !== false;
  const msg = mongoose.isValidObjectId(req.params.id) &&
    await Message.findByIdAndUpdate(req.params.id, { isRead }, { returnDocument: 'after' });
  if (!msg) return res.status(404).json({ error: 'Message not found' });
  res.json(msg);
});

router.delete('/:id', async (req, res) => {
  const msg = mongoose.isValidObjectId(req.params.id) && await Message.findByIdAndDelete(req.params.id);
  if (!msg) return res.status(404).json({ error: 'Message not found' });
  res.json({ message: 'Message deleted' });
});

module.exports = router;
