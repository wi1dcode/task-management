const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createTaskSchema,
  registerSchema,
  updateTaskSchema,
} = require('../validation/schemas');

test('registration rejects weak passwords and invalid usernames', () => {
  assert.equal(
    registerSchema.safeParse({ username: 'ab', password: 'password' }).success,
    false
  );
  assert.equal(
    registerSchema.safeParse({ username: 'valid-user', password: 'securepass1' }).success,
    true
  );
});

test('task input removes HTML and rejects an empty title', () => {
  const parsed = createTaskSchema.parse({
    title: '<b>Tâche importante</b>',
    description: '<img src=x onerror=alert(1)>Description',
  });

  assert.deepEqual(parsed, {
    title: 'Tâche importante',
    description: 'Description',
  });
  assert.equal(createTaskSchema.safeParse({ title: '   ' }).success, false);
});

test('task updates reject empty and unknown payloads', () => {
  assert.equal(updateTaskSchema.safeParse({}).success, false);
  assert.equal(updateTaskSchema.safeParse({ admin: true }).success, false);
  assert.equal(updateTaskSchema.safeParse({ isCompleted: true }).success, true);
});
