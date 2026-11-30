import { Router } from 'express';
import { AuthController } from './auth.controller';
import { requireAuth } from '../../middleware/auth';
import { createRateLimiter } from '../../middleware/rateLimiter';

export const authRouter = Router();

// Strict rate limiter for authentication endpoints: 20 attempts per minute in production, relaxed in test
const authLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: process.env.NODE_ENV === 'test' ? 1000 : 20,
  keyPrefix: 'rl:auth'
});

authRouter.post('/auth/register', authLimiter, AuthController.register);
authRouter.post('/auth/login', authLimiter, AuthController.login);
authRouter.post('/auth/refresh', authLimiter, AuthController.refresh);
authRouter.post('/auth/logout', AuthController.logout);
authRouter.post('/auth/logout-all', requireAuth, AuthController.logoutAll);
authRouter.get('/me', requireAuth, AuthController.getMe);
