
const request = require('supertest');
const app = require('../server');

test('GET /api/trainers returns a list of trainers', async () => {
  const res = await request(app).get('/api/trainers');

  expect(res.statusCode).toBe(200);
  expect(Array.isArray(res.body)).toBe(true);
  expect(res.body.length).toBeGreaterThan(0);
});

test('GET /api/trainers returns trainer details', async () => {
  const res = await request(app).get('/api/trainers');

  expect(res.body[0]).toHaveProperty('name');
  expect(res.body[0]).toHaveProperty('speciality');
});

test('POST /api/trainers/bmi calculates BMI correctly', async () => {
  const res = await request(app)
    .post('/api/trainers/bmi')
    .send({
      weightKg: 75,
      heightCm: 175
    });

  expect(res.statusCode).toBe(200);
  expect(res.body.bmi).toBe(24.49);
  expect(res.body.category).toBe('Normal');
});

test('BMI calculator rejects invalid weight', async () => {
  const res = await request(app)
    .post('/api/trainers/bmi')
    .send({
      weightKg: -5,
      heightCm: 175
    });

  expect(res.statusCode).toBe(400);
});

test('BMI calculator rejects invalid height', async () => {
  const res = await request(app)
    .post('/api/trainers/bmi')
    .send({
      weightKg: 75,
      heightCm: 0
    });

  expect(res.statusCode).toBe(400);
});
