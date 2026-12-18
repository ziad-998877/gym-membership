// MEMBER 2: Membership plans
const express = require('express');
const mongoose = require('mongoose');
const Plan = require('../models/Plan');
const { verifyToken, isAdmin } = require('../middleware/auth');

const router = express.Router();

// A plan that is still on sale, or null
async function findPlan(id) {
  const plan = mongoose.isValidObjectId(id) ? await Plan.findById(id) : null;
  return plan && plan.isActive ? plan : null;
}

// Saves a new or edited plan and answers with it
async function savePlan(res, plan, status) {
  try {
    res.status(status).json(await plan.save());
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: 'Name, price (0 or more) and months (1 to 24) are required' });
    }
    if (err.code === 11000) return res.status(409).json({ error: 'A plan with this name already exists' });
    throw err;
  }
}

// Only these fields can be set from a request
function planFields(body = {}) {
  const fields = {};
  for (const key of ['name', 'price', 'months']) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  return fields;
}
// Everyone: the plans on sale, cheapest first
router.get('/', async (req, res) => {
  res.json(await Plan.find({ isActive: true }).sort({ price: 1 }));
});

router.get('/:id', async (req, res) => {
  const plan = await findPlan(req.params.id);
  if (!plan) return res.status(404).json({ error: 'Plan not found' });
  res.json(plan);
});
// Admin: add, edit and remove plans
router.post('/', verifyToken, isAdmin, async (req, res) => {
  await savePlan(res, new Plan(planFields(req.body)), 201);
});

router.put('/:id', verifyToken, isAdmin, async (req, res) => {
  const plan = await findPlan(req.params.id);
  if (!plan) return res.status(404).json({ error: 'Plan not found' });
  plan.set(planFields(req.body));
  await savePlan(res, plan, 200);
});

router.delete('/:id', verifyToken, isAdmin, async (req, res) => {
  const plan = await findPlan(req.params.id);
  if (!plan) return res.status(404).json({ error: 'Plan not found' });
  plan.isActive = false;
  await plan.save();
  res.json({ message: `${plan.name} removed` });
});

module.exports = router;