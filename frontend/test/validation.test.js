import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validatePassword,
  validateTask,
  validateUsername,
} from '../src/utils/validation.js';

test('validates account fields', () => {
  assert.notEqual(validateUsername('ab'), '');
  assert.equal(validateUsername('valid-user'), '');
  assert.notEqual(validatePassword('password'), '');
  assert.equal(validatePassword('securepass1'), '');
});

test('validates task fields', () => {
  assert.notEqual(validateTask('   '), '');
  assert.equal(validateTask('Préparer la soutenance', 'Relire les notes'), '');
});
