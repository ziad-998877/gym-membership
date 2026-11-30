
const request = require('supertest');
const app = require('../server');

test('GET /api/classes returns a list of classes', async () => {
  const res = await request(app).get('/api/classes');

  expect(res.statusCode).toBe(200);
  expect(Array.isArray(res.body)).toBe(true);
  expect(res.body.length).toBeGreaterThan(0);
});

test('GET /api/classes returns class details', async () => {
  const res = await request(app).get('/api/classes');

  expect(res.body[0]).toHaveProperty('name');
  expect(res.body[0]).toHaveProperty('time');
  expect(res.body[0]).toHaveProperty('spotsLeft');
  expect(res.body[0]).toHaveProperty('capacity');
});

test('POST /api/classes/book creates a booking', async () => {
  const res = await request(app)
    .post('/api/classes/book')
    .send({
      email: 'student1@example.com',
      classId: 1
    });

  expect(res.statusCode).toBe(201);
  expect(res.body.message).toContain('Yoga');
});

test('Booking requires a valid email', async () => {
  const res = await request(app)
    .post('/api/classes/book')
    .send({
      email: 'wrong-email',
      classId: 1
    });

  expect(res.statusCode).toBe(400);
});

test('Booking requires an existing class', async () => {
  const res = await request(app)
    .post('/api/classes/book')
    .send({
      email: 'student2@example.com',
      classId: 999
    });

  expect(res.statusCode).toBe(404);
});

test('A user cannot book the same class twice', async () => {
  const res = await request(app)
    .post('/api/classes/book')
    .send({
      email: 'student1@example.com',
      classId: 1
    });

  expect(res.statusCode).toBe(409);
});
