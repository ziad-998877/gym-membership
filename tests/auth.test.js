const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const { verifyToken, isAdmin } = require('../middleware/auth');
const { connect, disconnect } = require('./setup');

// First run downloads MongoDB, so allow more than the default 5 seconds
beforeAll(connect, 120000);
afterAll(disconnect);

const user = { name: 'Test User', email: 'member@example.com', password: 'Test_pass1' };
const register = body => request(app).post('/api/auth/register').send(body);
const login = body => request(app).post('/api/auth/login').send(body);
const me = token => request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

describe('Register', () => {
  test('succeeds and stores a hashed password', async () => {
    const res = await register(user);
    expect(res.statusCode).toBe(201);
    const saved = await User.findOne({ email: user.email }).select('+password');
    expect(saved.password).not.toBe(user.password);
  });

  test('duplicate email fails, even with different letter case', async () => {
    expect((await register(user)).statusCode).toBe(409);
    expect((await register({ ...user, email: 'MEMBER@example.com' })).statusCode).toBe(409);
  });

  test.each([
    ['missing fields', { email: 'a@b.com' }],
    ['invalid email', { ...user, email: 'not-an-email' }],
    ['short password', { ...user, email: 'short@example.com', password: '123' }],
    ['very long name', { ...user, email: 'long@example.com', name: 'x'.repeat(61) }]
  ])('%s fails', async (_, body) => {
    expect((await register(body)).statusCode).toBe(400);
  });

  test('cannot register as an admin', async () => {
    await register({ ...user, email: 'sneaky@example.com', role: 'admin' });
    const saved = await User.findOne({ email: 'sneaky@example.com' });
    expect(saved.role).toBe('member');
  });
});

describe('Login', () => {
  test('returns a token and the user without the password', async () => {
    const res = await login({ email: user.email, password: user.password });
    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe(user.email);
    expect(res.body.user.password).toBeUndefined();
  });

  test('wrong password fails', async () => {
    const res = await login({ email: user.email, password: 'wrong' });
    expect(res.statusCode).toBe(401);
  });

  test('MongoDB operators are rejected', async () => {
    const res = await login({ email: { $ne: null }, password: user.password });
    expect(res.statusCode).toBe(400);
  });
});

describe('Profile (/me)', () => {
  let token;
  beforeAll(async () => {
    token = (await login({ email: user.email, password: user.password })).body.token;
  });

  test('returns the logged-in user', async () => {
    const res = await me(token);
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({ name: user.name, email: user.email, role: 'member' });
    expect(res.body.password).toBeUndefined();
  });

  test('updates the name', async () => {
    const update = body => request(app).put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`).send(body);
    expect((await update({ name: 'New Name' })).statusCode).toBe(200);
    expect((await me(token)).body.name).toBe('New Name');
    expect((await update({ name: '  ' })).statusCode).toBe(400);
  });

  test('needs a valid token', async () => {
    expect((await request(app).get('/api/auth/me')).statusCode).toBe(401);
    expect((await me('not-a-token')).statusCode).toBe(401);
    const forged = jwt.sign({ id: '507f1f77bcf86cd799439011' }, 'another-secret');
    expect((await me(forged)).statusCode).toBe(401);
    const { id } = jwt.decode(token);
    const expired = jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: -1 });
    expect((await me(expired)).statusCode).toBe(401);
  });

  test('a deleted user cannot keep using the token', async () => {
    const other = { ...user, email: 'deleted@example.com' };
    await register(other);
    const otherToken = (await login(other)).body.token;
    await User.deleteOne({ email: other.email });
    expect((await me(otherToken)).statusCode).toBe(401);
  });
});

test('isAdmin lets admins in and blocks members', async () => {
  const express = require('express');
  const adminApp = express().get('/', verifyToken, isAdmin, (req, res) => res.json({ ok: true }));
  const { token } = (await login({ email: user.email, password: user.password })).body;
  const visit = () => request(adminApp).get('/').set('Authorization', `Bearer ${token}`);

  expect((await visit()).statusCode).toBe(403);
  await User.updateOne({ email: user.email }, { role: 'admin' });
  expect((await visit()).statusCode).toBe(200);
});
