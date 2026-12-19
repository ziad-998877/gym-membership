const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  gymClass: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true }
}, { timestamps: true });

// The database itself refuses a second booking of the same class by the same user
bookingSchema.index({ user: 1, gymClass: 1 }, { unique: true });

module.exports = mongoose.model('Booking', bookingSchema);