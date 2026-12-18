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