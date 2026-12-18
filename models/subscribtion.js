const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', required: true },
  // Copied from the plan, so a later price change doesn't change what was paid
  price: { type: Number, required: true },
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date, required: true },
  status: { type: String, enum: ['active', 'cancelled', 'expired'], default: 'active' }
}, { timestamps: true });

// The database itself allows only one active subscription per user,
// so clicking "Subscribe" twice quickly cannot create two
subscriptionSchema.index(
  { user: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } }
);

// Active subscriptions whose end date has passed become expired
subscriptionSchema.statics.expireOld = function () {
  return this.updateMany({ status: 'active', endDate: { $lte: new Date() } }, { status: 'expired' });
};

module.exports = mongoose.model('Subscription', subscriptionSchema);