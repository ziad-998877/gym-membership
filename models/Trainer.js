const mongoose = require('mongoose');

const trainerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  speciality: { type: String, required: true, trim: true, maxlength: 60 },
  bio: { type: String, default: '', trim: true, maxlength: 300 }
}, { timestamps: true });

module.exports = mongoose.model('Trainer', trainerSchema);
