const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const Class = require('../models/Class');
const Booking = require('../models/Booking');
const { connect, disconnect } = require('./setup');

let sara, ali, admin, yoga;

async function login(name, role = 'member') {
  const user = await User.create({ name, email: `${name}@example.com`, password: 'hash', role });
  const auth = `Bearer ${jwt.sign({ id: user.id }, process.env.JWT_SECRET)}`;
  const send = method => (path, body) => request(app)[method](path).set('Authorization', auth).send(body);
  return { get: send('get'), post: send('post'), delete: send('delete') };
}

const book = (user, classId = yoga.id) => user.post('/api/bookings', { classId });
const bookedCount = async () => (await Class.findById(yoga.id)).booked;

beforeAll(async () => {
  await connect();
  sara = await login('sara');
  ali = await login('ali');
  admin = await login('admin', 'admin');
}, 120000);
afterAll(disconnect);
beforeEach(async () => {
  await Promise.all([Class.deleteMany(), Booking.deleteMany()]);
  yoga = await Class.create({ name: 'Yoga', time: 'Monday 10:00 AM', capacity: 2 });
});

test('every route needs a login', async () => {
  expect((await request(app).post('/api/bookings')).statusCode).toBe(401);
  expect((await request(app).get('/api/bookings/me')).statusCode).toBe(401);
  expect((await request(app).get('/api/bookings')).statusCode).toBe(401);
  expect((await request(app).delete('/api/bookings/1')).statusCode).toBe(401);
});

test('booking takes a spot and shows in my bookings only', async () => {
  const res = await book(sara);
  expect(res.statusCode).toBe(201);
  expect(res.body.message).toContain('Yoga');
  expect(await bookedCount()).toBe(1);

  const mine = await sara.get('/api/bookings/me');
  expect(mine.body).toHaveLength(1);
  expect(mine.body[0].gymClass).toMatchObject({ name: 'Yoga', time: 'Monday 10:00 AM' });
  expect((await ali.get('/api/bookings/me')).body).toEqual([]);
});

test('cannot book the same class twice, even at the same moment', async () => {
  const results = await Promise.all([1, 2, 3].map(() => book(sara)));
  expect(results.map(r => r.statusCode).filter(s => s === 201)).toHaveLength(1);
  expect((await book(sara)).statusCode).toBe(409);
  expect(await Booking.countDocuments()).toBe(1);
  expect(await bookedCount()).toBe(1);
});

test('the last spot goes to one member only', async () => {
  await Class.updateOne({ _id: yoga.id }, { capacity: 1 });
  const results = await Promise.all([sara, ali, admin].map(user => book(user)));
  expect(results.map(r => r.statusCode).sort()).toEqual([201, 409, 409]);
  expect(await Booking.countDocuments()).toBe(1);
  expect(await bookedCount()).toBe(1);
});

test('a missing or malformed class gives 404', async () => {
  for (const id of [undefined, 'abc', 1, { $ne: null }, '000000000000000000000000']) {
    expect((await sara.post('/api/bookings', { classId: id })).statusCode).toBe(404);
  }
  expect(await bookedCount()).toBe(0);
});

test('cancelling frees the spot, once', async () => {
  await book(sara);
  const { _id } = (await sara.get('/api/bookings/me')).body[0];
  expect((await sara.delete(`/api/bookings/${_id}`)).statusCode).toBe(200);
  expect((await sara.delete(`/api/bookings/${_id}`)).statusCode).toBe(404);
  expect((await sara.delete('/api/bookings/abc')).statusCode).toBe(404);
  expect(await bookedCount()).toBe(0);
  expect((await book(sara)).statusCode).toBe(201);
});

test("cannot cancel someone else's booking", async () => {
  await book(sara);
  const { _id } = (await sara.get('/api/bookings/me')).body[0];
  expect((await ali.delete(`/api/bookings/${_id}`)).statusCode).toBe(404);
  expect(await bookedCount()).toBe(1);
});

test('only admins see all bookings', async () => {
  await book(sara);
  expect((await sara.get('/api/bookings')).statusCode).toBe(403);
  const res = await admin.get('/api/bookings');
  expect(res.statusCode).toBe(200);
  expect(res.body[0].user).toMatchObject({ name: 'sara', email: 'sara@example.com' });
  expect(res.body[0].user.password).toBeUndefined();
  expect(res.body[0].gymClass.name).toBe('Yoga');
}); 