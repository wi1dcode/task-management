const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'task_session';
const SESSION_DURATION_MS = 60 * 60 * 1000;
const TOKEN_OPTIONS = {
  algorithm: 'HS256',
  audience: 'task-management-web',
  issuer: 'task-management-api',
};

function cookieOptions(config) {
  return {
    httpOnly: true,
    secure: config.cookieSecure ?? config.isProduction,
    sameSite: 'strict',
    path: '/',
  };
}

function createSessionToken(userId, config) {
  return jwt.sign({}, config.jwtSecret, {
    ...TOKEN_OPTIONS,
    subject: String(userId),
    expiresIn: '1h',
  });
}

function setSessionCookie(res, userId, config) {
  res.cookie(COOKIE_NAME, createSessionToken(userId, config), {
    ...cookieOptions(config),
    maxAge: SESSION_DURATION_MS,
  });
}

function clearSessionCookie(res, config) {
  res.clearCookie(COOKIE_NAME, cookieOptions(config));
}

function verifySessionToken(token, config) {
  return jwt.verify(token, config.jwtSecret, {
    ...TOKEN_OPTIONS,
    algorithms: ['HS256'],
  });
}

module.exports = {
  COOKIE_NAME,
  clearSessionCookie,
  createSessionToken,
  setSessionCookie,
  verifySessionToken,
};
