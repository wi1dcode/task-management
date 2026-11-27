const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const pino = require('pino');
const request = require('supertest');
const { createApp } = require('../app');
const { COOKIE_NAME, createSessionToken } = require('../lib/session');

const userId = new mongoose.Types.ObjectId().toString();
const otherUserTaskId = new mongoose.Types.ObjectId().toString();
const config = {
  nodeEnv: 'test',
  isProduction: false,
  jwtSecret: 'test-secret-with-more-than-thirty-two-characters',
  clientOrigins: ['http://localhost:3000'],
};

class FakeTask {
  static lastFilter;

  constructor(data) {
    Object.assign(this, data, { _id: new mongoose.Types.ObjectId().toString() });
  }

  async save() {
    return this;
  }

  static async findOneAndUpdate(filter, update) {
    FakeTask.lastFilter = filter;
    return { _id: filter._id, ...update.$set, user: filter.user };
  }

  static async findOneAndDelete(filter) {
    FakeTask.lastFilter = filter;
    return { _id: filter._id, user: filter.user };
  }

  static find() {
    return {
      sort() {
        return {
          lean: async () => [],
        };
      },
    };
  }
}

const FakeUser = class {};
const app = createApp({
  config,
  logger: pino({ level: 'silent' }),
  models: { Task: FakeTask, User: FakeUser },
});
const sessionCookie = `${COOKIE_NAME}=${createSessionToken(userId, config)}`;

test('protected routes reject missing authentication', async () => {
  const response = await request(app).get('/api/tasks');
  assert.equal(response.status, 401);
});

test('CORS rejects an unknown browser origin', async () => {
  const response = await request(app)
    .get('/api/health')
    .set('Origin', 'https://example.invalid');
  assert.equal(response.status, 403);
});

test('task updates are restricted to the authenticated owner', async () => {
  const response = await request(app)
    .put(`/api/tasks/${otherUserTaskId}`)
    .set('Cookie', sessionCookie)
    .send({ title: 'Nouveau titre' });

  assert.equal(response.status, 200);
  assert.deepEqual(FakeTask.lastFilter, {
    _id: otherUserTaskId,
    user: userId,
  });
});

test('task deletions are restricted to the authenticated owner', async () => {
  const response = await request(app)
    .delete(`/api/tasks/${otherUserTaskId}`)
    .set('Cookie', sessionCookie);

  assert.equal(response.status, 204);
  assert.deepEqual(FakeTask.lastFilter, {
    _id: otherUserTaskId,
    user: userId,
  });
});

test('task routes reject malformed identifiers and unexpected fields', async () => {
  const invalidId = await request(app)
    .put('/api/tasks/not-an-id')
    .set('Cookie', sessionCookie)
    .send({ title: 'Titre' });
  const unexpectedField = await request(app)
    .put(`/api/tasks/${otherUserTaskId}`)
    .set('Cookie', sessionCookie)
    .send({ user: new mongoose.Types.ObjectId().toString() });

  assert.equal(invalidId.status, 400);
  assert.equal(unexpectedField.status, 422);
});
