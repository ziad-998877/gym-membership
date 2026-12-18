const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const Plan = require('../models/Plan');
const { connect, disconnect } = require('./setup');

let member, admin;

// Creates a user directly and returns helpers that send their token
async function loginAs(role) {
  const user = await User.create({ name: role, email: `${role}@example.com`, password: 'hash', role });
  const auth = `Bearer ${jwt.sign({ id: user.id }, process.env.JWT_SECRET)}`;
  const send = method => (path, body) => request(app)[method](path).set('Authorization', auth).send(body);
  return { get: send('get'), post: send('post'), put: send('put'), delete: send('delete') };
}

beforeAll(async () => {
  await connect();
  member = await loginAs('member');
  admin = await loginAs('admin');
}, 120000);

afterAll(disconnect);
beforeEach(() => Plan.deleteMany());

const monthly = { name: 'Monthly', price: 30, months: 1 };
test('everyone sees the plans on sale, cheapest first', async () => {
  await Plan.create([
    { name: 'Yearly', price: 280, months: 12 },
    monthly,
    { name: 'Old', price: 10, months: 1, isActive: false }
  ]);
  const res = await request(app).get('/api/plans');
  expect(res.statusCode).toBe(200);
  expect(res.body.map(p => p.name)).toEqual(['Monthly', 'Yearly']);
});

test('get one plan, and 404 for a bad or removed id', async () => {
  const plan = await Plan.create(monthly);
  const old = await Plan.create({ name: 'Old', price: 10, months: 1, isActive: false });

  expect((await request(app).get(`/api/plans/${plan.id}`)).body.name).toBe('Monthly');
  expect((await request(app).get('/api/plans/123')).statusCode).toBe(404);
  expect((await request(app).get(`/api/plans/${old.id}`)).statusCode).toBe(404);
});

test('only admins can add, edit and remove plans', async () => {
  const plan = await Plan.create(monthly);
  expect((await request(app).post('/api/plans').send(monthly)).statusCode).toBe(401);
  expect((await member.post('/api/plans', monthly)).statusCode).toBe(403);
  expect((await member.put(`/api/plans/${plan.id}`, { price: 1 })).statusCode).toBe(403);
  expect((await member.delete(`/api/plans/${plan.id}`)).statusCode).toBe(403);
});
test('admin adds a plan', async () => {
  const res = await admin.post('/api/plans', { name: 'Quarterly', price: 80, months: 3 });
  expect(res.statusCode).toBe(201);
  expect(res.body).toMatchObject({ name: 'Quarterly', price: 80, months: 3, isActive: true });
});

test('a plan needs a name, a price and valid months', async () => {
  expect((await admin.post('/api/plans', { name: 'No price', months: 1 })).statusCode).toBe(400);
  expect((await admin.post('/api/plans', { ...monthly, price: -5 })).statusCode).toBe(400);
  expect((await admin.post('/api/plans', { ...monthly, months: 0 })).statusCode).toBe(400);
});

test('two plans on sale cannot have the same name', async () => {
  await admin.post('/api/plans', monthly);
  expect((await admin.post('/api/plans', monthly)).statusCode).toBe(409);
});

test('admin edits a plan and only the sent fields change', async () => {
  const plan = await Plan.create(monthly);
  const res = await admin.put(`/api/plans/${plan.id}`, { price: 35 });
  expect(res.statusCode).toBe(200);
  expect(res.body).toMatchObject({ name: 'Monthly', price: 35, months: 1 });
});

test('removing a plan hides it, and its name can be used again', async () => {
  const plan = await Plan.create(monthly);
  expect((await admin.delete(`/api/plans/${plan.id}`)).statusCode).toBe(200);
  expect((await request(app).get('/api/plans')).body).toHaveLength(0);
  expect(await Plan.countDocuments()).toBe(1);

  expect((await admin.post('/api/plans', monthly)).statusCode).toBe(201);
});