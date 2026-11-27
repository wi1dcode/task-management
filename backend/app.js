const cookieParser = require('cookie-parser');
const cors = require('cors');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const helmet = require('helmet');
const mongoose = require('mongoose');
const pinoHttp = require('pino-http');
const Task = require('./models/Task');
const User = require('./models/User');
const { HttpError, errorHandler, notFound } = require('./middleware/errors');
const { createAuthRouter } = require('./routes/auth');
const { createTaskRouter } = require('./routes/tasks');

function createApp({ config, logger, models = {} }) {
  const app = express();
  const UserModel = models.User ?? User;
  const TaskModel = models.Task ?? Task;

  app.disable('x-powered-by');
  if (config.isProduction) {
    app.set('trust proxy', 1);
  }

  app.use(
    pinoHttp({
      logger,
      redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
    })
  );
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || config.clientOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new HttpError(403, 'Origine non autorisée'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
      maxAge: 600,
    })
  );
  app.use(express.json({ limit: '16kb', strict: true }));
  app.use(cookieParser());
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { message: 'Trop de requêtes. Réessayez plus tard.' },
    })
  );

  app.get('/api/health', (req, res) => {
    const databaseReady = mongoose.connection.readyState === 1;
    return res
      .status(databaseReady ? 200 : 503)
      .json({ status: databaseReady ? 'ok' : 'degraded' });
  });
  app.use('/api/auth', createAuthRouter({ config, UserModel }));
  app.use('/api/tasks', createTaskRouter({ config, TaskModel }));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
