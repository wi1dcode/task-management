const express = require('express');
const mongoose = require('mongoose');
const { createAuthMiddleware } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const {
  createTaskSchema,
  updateTaskSchema,
} = require('../validation/schemas');

function validateTaskId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({ message: 'Identifiant de tâche invalide' });
  }
  return next();
}

function createTaskRouter({ config, TaskModel }) {
  const router = express.Router();
  router.use(createAuthMiddleware(config));

  router.get('/', async (req, res) => {
    const tasks = await TaskModel.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .lean();
    return res.json(tasks);
  });

  router.post('/', validateBody(createTaskSchema), async (req, res) => {
    const task = new TaskModel({
      ...req.validatedBody,
      user: req.user.id,
    });

    await task.save();
    return res.status(201).json(task);
  });

  router.put('/:id', validateTaskId, validateBody(updateTaskSchema), async (req, res) => {
    const task = await TaskModel.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: req.validatedBody },
      { returnDocument: 'after', runValidators: true }
    );

    if (!task) {
      return res.status(404).json({ message: 'Tâche introuvable' });
    }

    return res.json(task);
  });

  router.delete('/:id', validateTaskId, async (req, res) => {
    const task = await TaskModel.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!task) {
      return res.status(404).json({ message: 'Tâche introuvable' });
    }

    return res.status(204).send();
  });

  return router;
}

module.exports = { createTaskRouter };
