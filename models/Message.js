const mongoose = require('mongoose');

// A message sent from the contact form
const messageSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 100 },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  isRead: { type: Boolean, default: false } // the admin marks it read from the dashboard
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);
