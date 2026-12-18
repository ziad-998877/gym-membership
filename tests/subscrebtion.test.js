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
test('every route needs a login', async () => {
  expect((await request(app).get('/api/subscriptions')).statusCode).toBe(401);
  expect((await request(app).get('/api/subscriptions/me')).statusCode).toBe(401);
  expect((await request(app).post('/api/subscriptions')).statusCode).toBe(401);
  expect((await request(app).post('/api/subscriptions/cancel')).statusCode).toBe(401);
});

test('subscribe to a plan', async () => {
  const res = await subscribe(member);
  expect(res.statusCode).toBe(201);
  expect(res.body).toMatchObject({ user: member.id, price: 80, status: 'active' });
  expect(res.body.plan.name).toBe('Quarterly');

  const start = new Date(res.body.startDate);
  start.setMonth(start.getMonth() + 3);
  expect(new Date(res.body.endDate)).toEqual(start);
});

test('cannot subscribe to a missing or removed plan', async () => {
  expect((await member.post('/api/subscriptions', { planId: '123' })).statusCode).toBe(404);
  expect((await member.post('/api/subscriptions', {})).statusCode).toBe(404);

  plan.isActive = false;
  await plan.save();
  expect((await subscribe(member)).statusCode).toBe(404);
});

test('cannot have two active subscriptions, even at the same moment', async () => {
  const results = await Promise.all([1, 2, 3].map(() => subscribe(member)));
  expect(results.map(r => r.statusCode).sort()).toEqual([201, 409, 409]);
  expect(await Subscription.countDocuments()).toBe(1);
});

test('an ended subscription expires, then you can subscribe again', async () => {
  await Subscription.create({
    user: member.id, plan: plan.id, price: 80,
    startDate: new Date('2020-01-01'), endDate: new Date('2020-04-01')
  });
  expect((await subscribe(member)).statusCode).toBe(201);

  const mine = (await member.get('/api/subscriptions/me')).body;
  expect(mine.map(s => s.status)).toEqual(['active', 'expired']);
});

test('/me returns only my subscriptions', async () => {
  await subscribe(member);
  await subscribe(admin);
  const res = await member.get('/api/subscriptions/me');
  expect(res.body).toHaveLength(1);
  expect(res.body[0].user).toBe(member.id);
});

test('cancel my subscription', async () => {
  expect((await member.post('/api/subscriptions/cancel')).statusCode).toBe(409);

  await subscribe(member);
  const res = await member.post('/api/subscriptions/cancel');
  expect(res.statusCode).toBe(200);
  expect(res.body.status).toBe('cancelled');

  expect((await subscribe(member)).statusCode).toBe(201);
});

test('the price paid stays the same when the plan price changes', async () => {
  await subscribe(member);
  plan.price = 100;
  await plan.save();
  expect((await member.get('/api/subscriptions/me')).body[0].price).toBe(80);
});
test('only admins see everyone', async () => {
  await subscribe(member);
  expect((await member.get('/api/subscriptions')).statusCode).toBe(403);

  const res = await admin.get('/api/subscriptions');
  expect(res.statusCode).toBe(200);
  expect(res.body.active).toBe(1);
  expect(res.body.subscriptions[0].user).toMatchObject({ name: 'member', email: 'member@example.com' });
  expect(res.body.subscriptions[0].user.password).toBeUndefined();
  expect(res.body.subscriptions[0].plan.name).toBe('Quarterly');
});