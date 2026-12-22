const mongoose = require('mongoose');

const classSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  time: { type: String, required: true, trim: true, maxlength: 60 }, // e.g. "Monday 10:00 AM"
  capacity: {
    type: Number,
    required: true,
    min: 1,
    max: 500,
    validate: { validator: Number.isInteger, message: 'Capacity must be a whole number' }
  },
  // How many spots are taken. Only routes/bookings.js changes it
  booked: { type: Number, default: 0 }
});

module.exports = mongoose.model('Class', classSchema);