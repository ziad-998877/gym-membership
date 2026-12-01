const express = require('express');
const router = express.Router();

let messages = [];

router.post('/', (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  messages.push({ id: messages.length + 1, name, email, message, date: new Date() });
  res.status(201).json({ ok: true });
});

router.get('/', (req, res) => res.json(messages));

router.get('/stats', (req, res) => res.json({ messages: messages.length }));

module.exports = router;