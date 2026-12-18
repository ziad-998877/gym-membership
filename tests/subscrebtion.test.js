const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const Plan = require('../models/Plan');
const Subscription = require('../models/Subscription');
const { connect, disconnect } = require('./setup');

let member, admin, plan;

// Creates a user directly and returns helpers that send their token
async function loginAs(role) {
  const user = await User.create({ name: role, email: `${role}@example.com`, password: 'hash', role });
  const auth = `Bearer ${jwt.sign({ id: user.id }, process.env.JWT_SECRET)}`;
  return {
    id: user.id,
    get: path => request(app).get(path).set('Authorization', auth),
    post: (path, body) => request(app).post(path).set('Authorization', auth).send(body)
  };
}

// First run downloads MongoDB, so allow more than the default 5 seconds
beforeAll(async () => {
  await connect();
  member = await loginAs('member');
  admin = await loginAs('admin');
}, 120000);
afterAll(disconnect);
beforeEach(async () => {
  await Promise.all([Plan.deleteMany(), Subscription.deleteMany()]);
  plan = await Plan.create({ name: 'Quarterly', price: 80, months: 3 });
});

const subscribe = who => who.post('/api/subscriptions', { planId: plan.id });