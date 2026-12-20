const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const Trainer = require('../models/Trainer');
const Review = require('../models/Review');
const { connect, disconnect } = require('./setup');

let member, other, admin, trainer;

// Creates a user directly and returns helpers that send their token
async function loginAs(name, role = 'member') {
  const user = await User.create({ name, email: `${name}@example.com`, password: 'hash', role });
  const auth = `Bearer ${jwt.sign({ id: user.id }, process.env.JWT_SECRET)}`;
  return {
    id: user.id,
    review: body => request(app).post('/api/reviews').set('Authorization', auth)
      .send({ trainerId: trainer.id, rating: 5, ...body }),
    remove: id => request(app).delete('/api/reviews/' + id).set('Authorization', auth)
  };
}

// First run downloads MongoDB, so allow more than the default 5 seconds
beforeAll(async () => {
  await connect();
  trainer = await Trainer.create({ name: 'Ali', speciality: 'Boxing' });
  member = await loginAs('member');
  other = await loginAs('other');
  admin = await loginAs('admin', 'admin');
}, 120000);
afterAll(disconnect);
beforeEach(() => Review.deleteMany());

test('a member adds a review and everyone can see it', async () => {
  // Sending another user's id must not change who wrote the review
  const added = await member.review({ comment: 'Great', user: other.id });
  expect(added.statusCode).toBe(201);

  const res = await request(app).get('/api/reviews/trainer/' + trainer.id);
  expect(res.body).toHaveLength(1);
  expect(res.body[0]).toMatchObject({ rating: 5, comment: 'Great', user: { name: 'member' } });
  expect(res.body[0].user.email).toBeUndefined();
});

test('adding and deleting need a login', async () => {
  expect((await request(app).post('/api/reviews').send({})).statusCode).toBe(401);
  expect((await request(app).delete('/api/reviews/' + trainer.id)).statusCode).toBe(401);
});

test('rejects a bad rating or an unknown trainer', async () => {
  for (const rating of [0, 6, 4.5, 'abc', null]) {
    expect((await member.review({ rating })).statusCode).toBe(400);
  }
  expect((await member.review({ trainerId: member.id })).statusCode).toBe(404);
  expect((await member.review({ trainerId: 'not-an-id' })).statusCode).toBe(404);
  expect(await Review.countDocuments()).toBe(0);
});

test('cannot review the same trainer twice, even at the same moment', async () => {
  const results = await Promise.all([1, 2, 3].map(() => member.review()));
  expect(results.map(r => r.statusCode).sort()).toEqual([201, 409, 409]);
  expect((await other.review()).statusCode).toBe(201);
});

test('only the owner or an admin can delete a review', async () => {
  const first = (await member.review()).body._id;
  expect((await other.remove(first)).statusCode).toBe(403);
  expect((await member.remove(first)).statusCode).toBe(200);
  expect((await member.remove(first)).statusCode).toBe(404);

  const second = (await member.review()).body._id;
  expect((await admin.remove(second)).statusCode).toBe(200);
});
