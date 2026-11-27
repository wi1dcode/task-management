const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const pino = require('pino');
const request = require('supertest');
const { createApp } = require('../app');

class FakeQuery {
  constructor(value) {
    this.value = value;
  }

  select() {
    return this;
  }

  then(resolve, reject) {
    return Promise.resolve(this.value).then(resolve, reject);
  }
}

const users = new Map();

class FakeUser {
  constructor({ username, password }) {
    this.id = new mongoose.Types.ObjectId().toString();
    this.username = username;
    this.password = password;
  }

  async save() {
    if (users.has(this.username)) {
      const error = new Error('Duplicate user');
      error.code = 11000;
      throw error;
    }
    users.set(this.username, this);
  }

  static findOne({ username }) {
    return new FakeQuery(users.get(username) ?? null);
  }

  static findById(id) {
    return new FakeQuery([...users.values()].find((user) => user.id === id) ?? null);
  }
}

const config = {
  nodeEnv: 'test',
  isProduction: false,
  jwtSecret: 'test-secret-with-more-than-thirty-two-characters',
  clientOrigins: ['http://localhost:3000'],
};
const app = createApp({
  config,
  logger: pino({ level: 'silent' }),
  models: { Task: class {}, User: FakeUser },
});

test.before(() => {
  const user = new FakeUser({
    username: 'login_user',
    password: bcrypt.hashSync('safe-password-2', 4),
  });
  users.set(user.username, user);
});

test('registration creates a protected cookie session without exposing the password', async () => {
  const agent = request.agent(app);
  const registration = await agent.post('/api/auth/register').send({
    username: 'Test_User',
    password: 'safe-password-1',
  });

  assert.equal(registration.status, 201);
  assert.equal(registration.body.user.username, 'test_user');
  assert.equal('password' in registration.body.user, false);
  assert.match(registration.headers['set-cookie'][0], /HttpOnly/i);
  assert.match(registration.headers['set-cookie'][0], /SameSite=Strict/i);

  const session = await agent.get('/api/auth/me');
  assert.equal(session.status, 200);

  const logout = await agent.post('/api/auth/logout');
  assert.equal(logout.status, 204);
  assert.equal((await agent.get('/api/auth/me')).status, 401);
});

test('login returns a generic error and restores a valid session', async () => {
  const agent = request.agent(app);
  const invalidLogin = await agent.post('/api/auth/login').send({
    username: 'login_user',
    password: 'wrong-password',
  });
  assert.equal(invalidLogin.status, 401);
  assert.equal(invalidLogin.body.message, 'Identifiants incorrects');

  const login = await agent.post('/api/auth/login').send({
    username: 'login_user',
    password: 'safe-password-2',
  });
  assert.equal(login.status, 200);
  assert.equal((await agent.get('/api/auth/me')).status, 200);
});
