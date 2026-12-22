const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  // Only the ids are stored. "ref" says which collection each id belongs to
  trainer: { type: mongoose.Schema.Types.ObjectId, ref: 'Trainer', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
    validate: { validator: Number.isInteger, message: 'Rating must be a whole number' }
  },
  comment: { type: String, default: '', trim: true, maxlength: 300 }
}, { timestamps: true });

// The database itself refuses a second review of the same trainer by the same user
reviewSchema.index({ trainer: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
