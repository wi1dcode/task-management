const {
  COOKIE_NAME,
  clearSessionCookie,
  verifySessionToken,
} = require('../lib/session');

function createAuthMiddleware(config) {
  return function authenticate(req, res, next) {
    const token = req.cookies?.[COOKIE_NAME];

    if (!token) {
      return res.status(401).json({ message: 'Authentification requise' });
    }

    try {
      const payload = verifySessionToken(token, config);

      if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
        throw new Error('Identifiant utilisateur absent');
      }

      req.user = { id: payload.sub };
      return next();
    } catch {
      clearSessionCookie(res, config);
      return res.status(401).json({ message: 'Session invalide ou expirée' });
    }
  };
}

module.exports = { createAuthMiddleware };
