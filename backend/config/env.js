const { z } = require('zod');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGO_URI: z.string().refine(
    (value) => /^mongodb(?:\+srv)?:\/\//.test(value),
    'MONGO_URI doit être une URL MongoDB valide'
  ),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET doit contenir au moins 32 caractères'),
  CLIENT_ORIGINS: z.string().default('http://localhost:3000'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

function loadConfig(environment = process.env) {
  const result = schema.safeParse(environment);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Configuration invalide — ${details}`);
  }

  const values = result.data;
  const clientOrigins = values.CLIENT_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (clientOrigins.length === 0) {
    throw new Error('Configuration invalide — CLIENT_ORIGINS ne peut pas être vide');
  }

  return Object.freeze({
    nodeEnv: values.NODE_ENV,
    isProduction: values.NODE_ENV === 'production',
    port: values.PORT,
    mongoUri: values.MONGO_URI,
    jwtSecret: values.JWT_SECRET,
    clientOrigins,
    logLevel: values.LOG_LEVEL,
  });
}

module.exports = { loadConfig };
