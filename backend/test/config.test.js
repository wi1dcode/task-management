const test = require('node:test');
const assert = require('node:assert/strict');
const { loadConfig } = require('../config/env');

test('configuration rejects missing or weak secrets', () => {
  assert.throws(() =>
    loadConfig({
      MONGO_URI: 'mongodb://127.0.0.1:27017/test',
      JWT_SECRET: 'short',
    })
  );
});

test('configuration parses ports and allowed origins', () => {
  const config = loadConfig({
    NODE_ENV: 'production',
    PORT: '8080',
    MONGO_URI: 'mongodb://127.0.0.1:27017/test',
    JWT_SECRET: 'a-secure-secret-with-at-least-32-characters',
    CLIENT_ORIGINS: 'https://app.example.com, https://admin.example.com',
    LOG_LEVEL: 'warn',
  });

  assert.equal(config.port, 8080);
  assert.equal(config.isProduction, true);
  assert.equal(config.cookieSecure, true);
  assert.deepEqual(config.clientOrigins, [
    'https://app.example.com',
    'https://admin.example.com',
  ]);
});

test('configuration builds an encoded MongoDB URI for containers', () => {
  const config = loadConfig({
    MONGO_HOST: 'mongo',
    MONGO_DATABASE: 'task_management',
    MONGO_USERNAME: 'task_app',
    MONGO_PASSWORD: 'password@with:symbols',
    JWT_SECRET: 'a-secure-secret-with-at-least-32-characters',
    COOKIE_SECURE: 'false',
  });

  assert.equal(
    config.mongoUri,
    'mongodb://task_app:password%40with%3Asymbols@mongo:27017/task_management?authSource=task_management'
  );
  assert.equal(config.cookieSecure, false);
});
