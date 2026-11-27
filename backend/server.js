require('dotenv').config({ quiet: true });

const mongoose = require('mongoose');
const pino = require('pino');
const { createApp } = require('./app');
const { connectDB } = require('./config/db');
const { loadConfig } = require('./config/env');

async function start() {
  const config = loadConfig();
  const logger = pino({ level: config.logLevel });

  await connectDB(config.mongoUri);
  logger.info('MongoDB connected');

  const app = createApp({ config, logger });
  const server = app.listen(config.port, () => {
    logger.info({ port: config.port }, 'API started');
  });

  async function shutdown(signal) {
    logger.info({ signal }, 'Stopping API');
    server.close(async () => {
      await mongoose.disconnect();
      logger.info('API stopped');
    });
  }

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));

  return server;
}

if (require.main === module) {
  start().catch((error) => {
    const logger = pino();
    logger.fatal({ err: error }, 'Unable to start API');
    process.exitCode = 1;
  });
}

module.exports = { start };
