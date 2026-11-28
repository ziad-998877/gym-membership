const request = require('supertest');
const app = require('../server');

describe('Auth API', () => {
  const user = { name: 'yousef', email: 'yousefawad752006@gmail.com', password: 'Yousef_@10' };

  test('register succeeds', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.statusCode).toBe(201);
  });

  test('duplicate register fails', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.statusCode).toBe(409);
  });

  test('register with missing fields fails', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'a@b.com' });
    expect(res.statusCode).toBe(400);
  });

  test('login succeeds with correct password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
    expect(res.statusCode).toBe(200);
  });

  test('login fails with wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong' });
    expect(res.statusCode).toBe(401);
  });
});