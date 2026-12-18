const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const { connect, disconnect } = require('./setup');

let member, admin;

// Creates a user directly and returns helpers that send their token
async function loginAs(role) {
  const user = await User.create({ name: role, email: `${role}@example.com`, password: 'hash', role });
  const auth = `Bearer ${jwt.sign({ id: user.id }, process.env.JWT_SECRET)}`;
  return {
    id: user.id,
    get: path => request(app).get(path).set('Authorization', auth),
    post: path => request(app).post(path).set('Authorization', auth)
  };
}

// First run downloads MongoDB, so allow more than the default 5 seconds
beforeAll(async () => {
  await connect();
  member = await loginAs('member');
  admin = await loginAs('admin');
}, 120000);
afterAll(disconnect);
beforeEach(() => Attendance.deleteMany());

test('every route needs a login', async () => {
  expect((await request(app).get('/api/attendance')).statusCode).toBe(401);
  expect((await request(app).get('/api/attendance/me')).statusCode).toBe(401);
  expect((await request(app).post('/api/attendance/check-in')).statusCode).toBe(401);
  expect((await request(app).post('/api/attendance/check-out')).statusCode).toBe(401);
});

test('check in, check out, then check in again', async () => {
  const visit = await member.post('/api/attendance/check-in');
  expect(visit.statusCode).toBe(201);
  expect(visit.body.checkOut).toBeNull();

  const closed = await member.post('/api/attendance/check-out');
  expect(closed.statusCode).toBe(200);
  expect(closed.body._id).toBe(visit.body._id);
  expect(closed.body.checkOut).not.toBeNull();

  expect((await member.post('/api/attendance/check-in')).statusCode).toBe(201);
});

test('cannot check in twice, even at the same moment', async () => {
  const results = await Promise.all([1, 2, 3].map(() => member.post('/api/attendance/check-in')));
  expect(results.map(r => r.statusCode).sort()).toEqual([201, 409, 409]);
  expect(await Attendance.countDocuments()).toBe(1);
});

test('cannot check out without checking in', async () => {
  expect((await member.post('/api/attendance/check-out')).statusCode).toBe(409);
});

test('/me returns only my visits, newest first', async () => {
  const old = { checkIn: new Date('2026-01-01'), checkOut: new Date('2026-01-01') };
  await Attendance.create({ user: member.id, ...old });
  await member.post('/api/attendance/check-in');
  await admin.post('/api/attendance/check-in');

  const res = await member.get('/api/attendance/me');
  expect(res.body).toHaveLength(2);
  expect(res.body.every(v => v.user === member.id)).toBe(true);
  expect(res.body[0].checkOut).toBeNull();
});

test('only admins see everyone', async () => {
  await member.post('/api/attendance/check-in');
  expect((await member.get('/api/attendance')).statusCode).toBe(403);

  const res = await admin.get('/api/attendance');
  expect(res.statusCode).toBe(200);
  expect(res.body.inside).toBe(1);
  expect(res.body.visits[0].user).toMatchObject({ name: 'member', email: 'member@example.com' });
  expect(res.body.visits[0].user.password).toBeUndefined();
});
