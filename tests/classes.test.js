const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const Class = require('../models/Class');
const Booking = require('../models/Booking');
const { connect, disconnect } = require('./setup');

const yoga = { name: 'Yoga', time: 'Monday 10:00 AM', capacity: 15 };
const missingId = '000000000000000000000000';
let member, admin;

async function loginAs(role) {
  const user = await User.create({ name: role, email: `${role}@example.com`, password: 'hash', role });
  const auth = `Bearer ${jwt.sign({ id: user.id }, process.env.JWT_SECRET)}`;
  const send = method => (path, body) => request(app)[method](path).set('Authorization', auth).send(body);
  return { id: user.id, post: send('post'), put: send('put'), delete: send('delete') };
}

beforeAll(async () => {
  await connect();
  member = await loginAs('member');
  admin = await loginAs('admin');
}, 120000);
afterAll(disconnect);
beforeEach(() => Promise.all([Class.deleteMany(), Booking.deleteMany()]));

test('anyone can see the classes and the spots left', async () => {
  await Class.create({ ...yoga, booked: 5 });
  const res = await request(app).get('/api/classes');
  expect(res.statusCode).toBe(200);
  expect(res.body).toEqual([{ id: expect.any(String), ...yoga, spotsLeft: 10 }]);
});

test('only admins can add, edit or delete a class', async () => {
  const { id } = await Class.create(yoga);
  expect((await request(app).post('/api/classes').send(yoga)).statusCode).toBe(401);
  expect((await member.post('/api/classes', yoga)).statusCode).toBe(403);
  expect((await member.put(`/api/classes/${id}`, { name: 'X' })).statusCode).toBe(403);
  expect((await member.delete(`/api/classes/${id}`)).statusCode).toBe(403);
});

test('admin adds a class, and cannot set the booked count', async () => {
  const res = await admin.post('/api/classes', { ...yoga, booked: 9 });
  expect(res.statusCode).toBe(201);
  expect(res.body).toMatchObject({ ...yoga, spotsLeft: 15 });
});

test.each([
  ['no body', undefined],
  ['no name', { ...yoga, name: ' ' }],
  ['no time', { ...yoga, time: undefined }],
  ['zero capacity', { ...yoga, capacity: 0 }],
  ['fractional capacity', { ...yoga, capacity: 2.5 }],
  ['text capacity', { ...yoga, capacity: 'many' }]
])('rejects a class with %s', async (_, body) => {
  expect((await admin.post('/api/classes', body)).statusCode).toBe(400);
  expect(await Class.countDocuments()).toBe(0);
});

test('admin edits a class', async () => {
  const { id } = await Class.create(yoga);
  const res = await admin.put(`/api/classes/${id}`, { time: 'Friday 1:00 PM' });
  expect(res.statusCode).toBe(200);
  expect(res.body).toMatchObject({ name: 'Yoga', time: 'Friday 1:00 PM', capacity: 15 });
  expect((await admin.put(`/api/classes/${id}`, { capacity: 'many' })).statusCode).toBe(400);
  expect((await admin.put(`/api/classes/${id}`, { capacity: 0 })).statusCode).toBe(400);
  expect((await admin.put(`/api/classes/${id}`, { name: '' })).statusCode).toBe(400);
});

test('capacity cannot go below the number already booked', async () => {
  const { id } = await Class.create({ ...yoga, booked: 5 });
  expect((await admin.put(`/api/classes/${id}`, { capacity: 4 })).statusCode).toBe(409);
  expect((await admin.put(`/api/classes/${id}`, { capacity: 5 })).statusCode).toBe(200);
});

test('deleting a class deletes its bookings only', async () => {
  const [a, b] = await Class.create([yoga, { ...yoga, name: 'Boxing' }]);
  await Booking.create([{ user: member.id, gymClass: a.id }, { user: member.id, gymClass: b.id }]);
  expect((await admin.delete(`/api/classes/${a.id}`)).statusCode).toBe(200);
  const left = await Booking.find();
  expect(left.map(x => String(x.gymClass))).toEqual([b.id]);
});

test('a missing or malformed class id gives 404', async () => {
  for (const id of [missingId, 'abc']) {
    expect((await admin.put(`/api/classes/${id}`, { name: 'X' })).statusCode).toBe(404);
    expect((await admin.delete(`/api/classes/${id}`)).statusCode).toBe(404);
  }
}); 
