const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const Message = require('../models/Message');
const { connect, disconnect } = require('./setup');

let member, admin;
const good = { name: 'Sara', email: 'sara@example.com', message: 'Do you have a pool?' };
const send = body => request(app).post('/api/contact').send(body);

// Creates a user directly and returns helpers that send their token
async function loginAs(role) {
  const user = await User.create({ name: role, email: `${role}@example.com`, password: 'hash', role });
  const auth = `Bearer ${jwt.sign({ id: user.id }, process.env.JWT_SECRET)}`;
  return {
    get: path => request(app).get(path).set('Authorization', auth),
    patch: (path, body) => request(app).patch(path).set('Authorization', auth).send(body),
    remove: path => request(app).delete(path).set('Authorization', auth)
  };
}

// First run downloads MongoDB, so allow more than the default 5 seconds
beforeAll(async () => {
  await connect();
  member = await loginAs('member');
  admin = await loginAs('admin');
}, 120000);
afterAll(disconnect);
beforeEach(() => Message.deleteMany());

test('anyone can send a message and the admin sees it', async () => {
  expect((await send(good)).statusCode).toBe(201);

  const res = await admin.get('/api/contact');
  expect(res.statusCode).toBe(200);
  expect(res.body).toHaveLength(1);
  expect(res.body[0]).toMatchObject({ ...good, isRead: false });

  const stats = await admin.get('/api/contact/stats');
  expect(stats.body).toEqual({ messages: 1, unread: 1 });
});

test('rejects missing fields, a bad email, objects and long text', async () => {
  for (const body of [
    {},
    { ...good, name: '' },
    { ...good, email: 'not-an-email' },
    { ...good, message: { $ne: null } },
    { ...good, message: 'x'.repeat(1001) }
  ]) {
    expect((await send(body)).statusCode).toBe(400);
  }
  expect(await Message.countDocuments()).toBe(0);
});

test('only admins can read, mark or delete messages', async () => {
  const id = (await Message.create(good)).id;
  expect((await request(app).get('/api/contact')).statusCode).toBe(401);
  expect((await member.get('/api/contact')).statusCode).toBe(403);
  expect((await member.get('/api/contact/stats')).statusCode).toBe(403);
  expect((await member.patch(`/api/contact/${id}/read`)).statusCode).toBe(403);
  expect((await member.remove('/api/contact/' + id)).statusCode).toBe(403);
});

test('admin marks a message read, then deletes it', async () => {
  const id = (await Message.create(good)).id;

  const read = await admin.patch(`/api/contact/${id}/read`);
  expect(read.body.isRead).toBe(true);
  expect((await admin.get('/api/contact/stats')).body.unread).toBe(0);

  const unread = await admin.patch(`/api/contact/${id}/read`, { isRead: false });
  expect(unread.body.isRead).toBe(false);

  expect((await admin.remove('/api/contact/' + id)).statusCode).toBe(200);
  expect((await admin.remove('/api/contact/' + id)).statusCode).toBe(404);
  expect((await admin.remove('/api/contact/not-an-id')).statusCode).toBe(404);
});
