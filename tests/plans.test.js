const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const Plan = require('../models/Plan');
const { connect, disconnect } = require('./setup');

let member, admin;

// Creates a user directly and returns helpers that send their token
async function loginAs(role) {
  const user = await User.create({ name: role, email: `${role}@example.com`, password: 'hash', role });
  const auth = `Bearer ${jwt.sign({ id: user.id }, process.env.JWT_SECRET)}`;
  const send = method => (path, body) => request(app)[method](path).set('Authorization', auth).send(body);
  return { get: send('get'), post: send('post'), put: send('put'), delete: send('delete') };
}

beforeAll(async () => {
  await connect();
  member = await loginAs('member');
  admin = await loginAs('admin');
}, 120000);

afterAll(disconnect);
beforeEach(() => Plan.deleteMany());

const monthly = { name: 'Monthly', price: 30, months: 1 };