const bcrypt = require('bcryptjs');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { createAuthMiddleware } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const {
  clearSessionCookie,
  setSessionCookie,
} = require('../lib/session');
const { loginSchema, registerSchema } = require('../validation/schemas');

const DUMMY_PASSWORD_HASH = bcrypt.hashSync('invalid-password-2026', 12);

function createAuthRouter({ config, UserModel }) {
  const router = express.Router();
  const authenticate = createAuthMiddleware(config);
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Trop de tentatives. Réessayez plus tard.' },
  });

  router.post('/register', limiter, validateBody(registerSchema), async (req, res) => {
    const { username, password } = req.validatedBody;
    const existingUser = await UserModel.findOne({ username });

    if (existingUser) {
      return res.status(409).json({ message: 'Ce nom d’utilisateur est indisponible' });
    }

    const user = new UserModel({
      username,
      password: await bcrypt.hash(password, 12),
    });

    try {
      await user.save();
    } catch (error) {
      if (error?.code === 11000) {
        return res.status(409).json({ message: 'Ce nom d’utilisateur est indisponible' });
      }
      throw error;
    }

    setSessionCookie(res, user.id, config);
    return res.status(201).json({ user: { id: user.id, username: user.username } });
  });

  /**
   * POST /api/auth/login — vérifie les identifiants et crée une session HttpOnly.
   */
  router.post('/login', limiter, validateBody(loginSchema), async (req, res) => {
    const { username, password } = req.validatedBody;
    const user = await UserModel.findOne({ username }).select('+password');
    const passwordMatches = await bcrypt.compare(
      password,
      user?.password ?? DUMMY_PASSWORD_HASH
    );

    if (!user || !passwordMatches) {
      return res.status(401).json({ message: 'Identifiants incorrects' });
    }

    setSessionCookie(res, user.id, config);
    return res.json({ user: { id: user.id, username: user.username } });
  });

  router.post('/logout', (req, res) => {
    clearSessionCookie(res, config);
    return res.status(204).send();
  });

  router.get('/me', authenticate, async (req, res) => {
    const user = await UserModel.findById(req.user.id).select('username');

    if (!user) {
      clearSessionCookie(res, config);
      return res.status(401).json({ message: 'Session invalide' });
    }

    return res.json({ user: { id: user.id, username: user.username } });
  });

  return router;
}

module.exports = { createAuthRouter };
