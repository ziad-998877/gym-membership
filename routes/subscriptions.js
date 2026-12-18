const express = require('express');
const mongoose = require('mongoose');
const Plan = require('../models/Plan');
const Subscription = require('../models/Subscription');
const { verifyToken, isAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken);

// Subscribe to a plan: body { planId }
router.post('/', async (req, res) => {
  const { planId } = req.body || {};
  const plan = mongoose.isValidObjectId(planId) && await Plan.findById(planId);
  if (!plan || !plan.isActive) return res.status(404).json({ error: 'Plan not found' });

  await Subscription.expireOld();
  const startDate = new Date();
  const endDate = new Date(startDate);
  endDate.setMonth(endDate.getMonth() + plan.months);

  try {
    const sub = await Subscription.create({ user: req.user._id, plan: plan._id, price: plan.price, startDate, endDate });
    res.status(201).json(await sub.populate('plan'));
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'You already have an active subscription' });
    throw err;
  }
});
// My subscriptions, newest first
router.get('/me', async (req, res) => {
  await Subscription.expireOld();
  res.json(await Subscription.find({ user: req.user._id }).sort({ startDate: -1 }).populate('plan'));
});

// Cancel my active subscription
router.post('/cancel', async (req, res) => {
  await Subscription.expireOld();
  const sub = await Subscription.findOneAndUpdate(
    { user: req.user._id, status: 'active' },
    { status: 'cancelled' },
    { returnDocument: 'after' }
  );
  if (!sub) return res.status(409).json({ error: 'You have no active subscription' });
  res.json(sub);
});
// Admin: how many are active now, and the last 100 subscriptions
router.get('/', isAdmin, async (req, res) => {
  await Subscription.expireOld();
  const [active, subscriptions] = await Promise.all([
    Subscription.countDocuments({ status: 'active' }),
    Subscription.find().sort({ startDate: -1 }).limit(100)
      .populate('user', 'name email').populate('plan', 'name')
  ]);
  res.json({ active, subscriptions });
});

module.exports = router;