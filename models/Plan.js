const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 40 },
  price: { type: Number, required: true, min: 0 },
  months: { type: Number, required: true, min: 1, max: 24 },
  // Deleting a plan only hides it, so old subscriptions still show their plan
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// Two plans on sale can't have the same name (a removed plan's name can be used again)
planSchema.index({ name: 1 }, { unique: true, partialFilterExpression: { isActive: true } });

module.exports = mongoose.model('Plan', planSchema);

