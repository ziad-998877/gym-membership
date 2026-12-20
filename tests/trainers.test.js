const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const Trainer = require('../models/Trainer');
const Review = require('../models/Review');
const { connect, disconnect } = require('./setup');

const ali = { name: 'Ali', speciality: 'Boxing' };
let member, admin;

// Creates a user directly and returns the user with a login header
async function loginAs(role) {
  const user = await User.create({ name: role, email: `${role}@example.com`, password: 'hash', role });
  return { id: user.id, auth: `Bearer ${jwt.sign({ id: user.id }, process.env.JWT_SECRET)}` };
}

// First run downloads MongoDB, so allow more than the default 5 seconds
beforeAll(async () => {
  await connect();
  member = await loginAs('member');
  admin = await loginAs('admin');
}, 120000);
afterAll(disconnect);
beforeEach(() => Promise.all([Trainer.deleteMany(), Review.deleteMany()]));

test('GET /api/trainers returns trainers with their average rating', async () => {
  const trainer = await Trainer.create(ali);
  await Trainer.create({ name: 'Mona', speciality: 'Yoga' });
  await Review.create({ trainer: trainer.id, user: member.id, rating: 5 });
  await Review.create({ trainer: trainer.id, user: admin.id, rating: 4 });

  const res = await request(app).get('/api/trainers');
  expect(res.statusCode).toBe(200);
  expect(res.body[0]).toMatchObject({ ...ali, id: trainer.id, rating: 4.5, reviewCount: 2 });
  expect(res.body[1]).toMatchObject({ name: 'Mona', rating: null, reviewCount: 0 });
});

test('only admins can add, edit or delete a trainer', async () => {
  const { id } = await Trainer.create(ali);
  expect((await request(app).post('/api/trainers').send(ali)).statusCode).toBe(401);

  const asMember = req => req.set('Authorization', member.auth).send(ali);
  expect((await asMember(request(app).post('/api/trainers'))).statusCode).toBe(403);
  expect((await asMember(request(app).put('/api/trainers/' + id))).statusCode).toBe(403);
  expect((await asMember(request(app).delete('/api/trainers/' + id))).statusCode).toBe(403);
});

test('admin adds a trainer, and bad data is rejected', async () => {
  const add = body => request(app).post('/api/trainers').set('Authorization', admin.auth).send(body);
  expect((await add(ali)).statusCode).toBe(201);
  expect((await add({ name: 'No speciality' })).statusCode).toBe(400);
  expect(await Trainer.countDocuments()).toBe(1);
});

test('admin edits one field and the others stay the same', async () => {
  const { id } = await Trainer.create(ali);
  const edit = (path, body) => request(app).put('/api/trainers/' + path)
    .set('Authorization', admin.auth).send(body);

  const res = await edit(id, { speciality: 'Yoga' });
  expect(res.body).toMatchObject({ name: 'Ali', speciality: 'Yoga' });
  expect((await edit(id, { name: '' })).statusCode).toBe(400);
  expect((await edit('not-an-id', ali)).statusCode).toBe(404);
});

test('deleting a trainer deletes the reviews too', async () => {
  const { id } = await Trainer.create(ali);
  await Review.create({ trainer: id, user: member.id, rating: 5 });
  const remove = () => request(app).delete('/api/trainers/' + id).set('Authorization', admin.auth);

  expect((await remove()).statusCode).toBe(200);
  expect(await Review.countDocuments()).toBe(0);
  expect((await remove()).statusCode).toBe(404);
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
