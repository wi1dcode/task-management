const { z } = require('zod');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGO_URI: z
    .string()
    .refine(
      (value) => /^mongodb(?:\+srv)?:\/\//.test(value),
      'MONGO_URI doit être une URL MongoDB valide'
    )
    .optional(),
  MONGO_HOST: z.string().min(1).optional(),
  MONGO_PORT: z.coerce.number().int().min(1).max(65535).default(27017),
  MONGO_DATABASE: z.string().min(1).default('task_management'),
  MONGO_USERNAME: z.string().min(1).optional(),
  MONGO_PASSWORD: z.string().min(1).optional(),
  MONGO_AUTH_SOURCE: z.string().min(1).optional(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET doit contenir au moins 32 caractères'),
  CLIENT_ORIGINS: z.string().default('http://localhost:3000'),
  COOKIE_SECURE: z.enum(['true', 'false']).optional(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
}).superRefine((values, context) => {
  if (!values.MONGO_URI && !values.MONGO_HOST) {
    context.addIssue({
      code: 'custom',
      path: ['MONGO_URI'],
      message: 'MONGO_URI ou MONGO_HOST est requis',
    });
  }

  if (Boolean(values.MONGO_USERNAME) !== Boolean(values.MONGO_PASSWORD)) {
    context.addIssue({
      code: 'custom',
      path: ['MONGO_USERNAME'],
      message: 'MONGO_USERNAME et MONGO_PASSWORD doivent être définis ensemble',
    });
  }
});

function buildMongoUri(values) {
  if (values.MONGO_URI) return values.MONGO_URI;

  const credentials = values.MONGO_USERNAME
    ? `${encodeURIComponent(values.MONGO_USERNAME)}:${encodeURIComponent(values.MONGO_PASSWORD)}@`
    : '';
  const authSource = values.MONGO_AUTH_SOURCE ?? values.MONGO_DATABASE;
  const authentication = credentials
    ? `?authSource=${encodeURIComponent(authSource)}`
    : '';

  return `mongodb://${credentials}${values.MONGO_HOST}:${values.MONGO_PORT}/${encodeURIComponent(values.MONGO_DATABASE)}${authentication}`;
}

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
    mongoUri: buildMongoUri(values),
    jwtSecret: values.JWT_SECRET,
    clientOrigins,
    cookieSecure:
      values.COOKIE_SECURE === undefined
        ? values.NODE_ENV === 'production'
        : values.COOKIE_SECURE === 'true',
    logLevel: values.LOG_LEVEL,
  });
}

module.exports = { loadConfig };
