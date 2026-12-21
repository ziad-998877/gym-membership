const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const Progress = require('../models/Progress');
const { connect, disconnect } = require('./setup');

let member, other, admin;

// Creates a user directly and returns helpers that send their token
async function loginAs(name, role = 'member') {
  const user = await User.create({ name, email: `${name}@example.com`, password: 'hash', role });
  const auth = `Bearer ${jwt.sign({ id: user.id }, process.env.JWT_SECRET)}`;
  return {
    id: user.id,
    get: path => request(app).get(path).set('Authorization', auth),
    add: body => request(app).post('/api/progress').set('Authorization', auth).send({ weightKg: 80, ...body }),
    remove: id => request(app).delete('/api/progress/' + id).set('Authorization', auth)
  };
}

// First run downloads MongoDB, so allow more than the default 5 seconds
beforeAll(async () => {
  await connect();
  member = await loginAs('member');
  other = await loginAs('other');
  admin = await loginAs('admin', 'admin');
}, 120000);
afterAll(disconnect);
beforeEach(() => Progress.deleteMany());

test('every route needs a login', async () => {
  expect((await request(app).get('/api/progress')).statusCode).toBe(401);
  expect((await request(app).get('/api/progress/me')).statusCode).toBe(401);
  expect((await request(app).post('/api/progress').send({ weightKg: 80 })).statusCode).toBe(401);
  expect((await request(app).delete('/api/progress/' + member.id)).statusCode).toBe(401);
});

test('a member adds entries and sees only their own, newest first', async () => {
  // Sending another user's id must not change whose entry it is
  expect((await member.add({ weightKg: 85, date: '2026-01-01', user: other.id })).statusCode).toBe(201);
  expect((await member.add({ weightKg: '82.5', bodyFat: 20, note: 'Good week' })).statusCode).toBe(201);
  await other.add();

  const res = await member.get('/api/progress/me');
  expect(res.body.entries).toHaveLength(2);
  expect(res.body.entries.every(e => e.user === member.id)).toBe(true);
  expect(res.body.entries[0]).toMatchObject({ weightKg: 82.5, bodyFat: 20, note: 'Good week' });
  expect(res.body.change).toBe(-2.5);
});

test('rejects a bad weight, body fat or date', async () => {
  for (const body of [
    { weightKg: '' },
    { weightKg: 'abc' },
    { weightKg: 5 },
    { weightKg: 500 },
    { bodyFat: 90 },
    { bodyFat: 'abc' },
    { note: { $ne: null } },
    { date: 'not-a-date' },
    { date: '2999-01-01' }
  ]) {
    expect((await member.add(body)).statusCode).toBe(400);
  }
  expect(await Progress.countDocuments()).toBe(0);
});

test('only the owner or an admin can delete an entry', async () => {
  const first = (await member.add()).body._id;
  expect((await other.remove(first)).statusCode).toBe(403);
  expect((await member.remove(first)).statusCode).toBe(200);
  expect((await member.remove(first)).statusCode).toBe(404);

  const second = (await member.add()).body._id;
  expect((await admin.remove(second)).statusCode).toBe(200);
});

test('only admins see everyone, without passwords', async () => {
  await member.add();
  expect((await member.get('/api/progress')).statusCode).toBe(403);

  const res = await admin.get('/api/progress');
  expect(res.statusCode).toBe(200);
  expect(res.body[0].user).toMatchObject({ name: 'member', email: 'member@example.com' });
  expect(res.body[0].user.password).toBeUndefined();
});
