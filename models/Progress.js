const mongoose = require('mongoose');

// One progress entry of a member: their weight on a day, plus an optional note
const progressSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, default: Date.now },
  weightKg: { type: Number, required: true, min: 20, max: 400 },
  bodyFat: { type: Number, min: 1, max: 75, default: null }, // percent, optional
  note: { type: String, default: '', trim: true, maxlength: 200 }
}, { timestamps: true });

// Each member reads their own entries sorted by date, so index that
progressSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model('Progress', progressSchema);
