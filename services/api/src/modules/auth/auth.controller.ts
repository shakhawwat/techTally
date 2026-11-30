import { Request, Response, NextFunction } from 'express';
import { registerSchema, loginSchema, refreshSchema } from './auth.validation';
import { AuthService } from './auth.service';
import { env } from '../../config/env';

const REFRESH_COOKIE_NAME = 'techytally_rt';

function setRefreshTokenCookie(res: Response, refreshToken: string): void {
  const isProduction = env.NODE_ENV === 'production';
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    maxAge: env.JWT_REFRESH_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
    path: '/api/v1/auth'
  });
}

function clearRefreshTokenCookie(res: Response): void {
  const isProduction = env.NODE_ENV === 'production';
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    path: '/api/v1/auth'
  });
}

export class AuthController {
  public static async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid registration input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      };

      const result = await AuthService.register(parsed.data, meta);
      setRefreshTokenCookie(res, result.refreshToken);

      res.status(201).json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken,
          tokenType: 'Bearer',
          expiresIn: result.expiresIn,
          refreshToken: result.refreshToken // provided for mobile client secure storage
        },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'EMAIL_ALREADY_EXISTS') {
        res.status(409).json({
          success: false,
          error: {
            code: 'EMAIL_ALREADY_EXISTS',
            message: 'An account with this email address already exists.'
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }
      next(err);
    }
  }

  public static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid login credentials format',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      };

      const result = await AuthService.login(parsed.data, meta);
      setRefreshTokenCookie(res, result.refreshToken);

      res.status(200).json({
        success: true,
        data: {
          user: result.user,
          accessToken: result.accessToken,
          tokenType: 'Bearer',
          expiresIn: result.expiresIn,
          refreshToken: result.refreshToken
        },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'INVALID_CREDENTIALS') {
        res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password.'
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }
      if (msg === 'ACCOUNT_SUSPENDED') {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCOUNT_SUSPENDED',
            message: 'Your account has been suspended. Please contact support.'
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }
      next(err);
    }
  }

  public static async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsedBody = refreshSchema.safeParse(req.body);
      const rawToken =
        req.cookies?.[REFRESH_COOKIE_NAME] ||
        (parsedBody.success ? parsedBody.data.refreshToken : undefined) ||
        (req.headers['x-refresh-token'] as string);

      if (!rawToken) {
        res.status(401).json({
          success: false,
          error: {
            code: 'REFRESH_TOKEN_REQUIRED',
            message: 'Refresh token must be provided via cookie or request payload.'
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      };

      const result = await AuthService.refresh(rawToken, meta);
      setRefreshTokenCookie(res, result.refreshToken);

      res.status(200).json({
        success: true,
        data: {
          accessToken: result.accessToken,
          tokenType: 'Bearer',
          expiresIn: result.expiresIn,
          refreshToken: result.refreshToken
        },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'TOKEN_REUSE_DETECTED') {
        clearRefreshTokenCookie(res);
        res.status(401).json({
          success: false,
          error: {
            code: 'TOKEN_REUSE_DETECTED',
            message: 'Token reuse detected. All sessions in this chain have been revoked for your security.'
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }
      if (['INVALID_REFRESH_TOKEN', 'SESSION_NOT_FOUND', 'SESSION_EXPIRED', 'INVALID_REFRESH_TOKEN_SECRET'].includes(msg)) {
        clearRefreshTokenCookie(res);
        res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_SESSION',
            message: 'Your refresh session has expired or is invalid. Please sign in again.'
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }
      next(err);
    }
  }

  public static async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawToken =
        req.cookies?.[REFRESH_COOKIE_NAME] ||
        (req.body && req.body.refreshToken) ||
        (req.headers['x-refresh-token'] as string);

      const userPublicId = req.user?.publicId || 'anonymous';
      const meta = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      };

      await AuthService.logout(rawToken, userPublicId, meta);
      clearRefreshTokenCookie(res);

      res.status(200).json({
        success: true,
        data: {
          message: 'Logged out successfully.'
        },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async logoutAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      };

      await AuthService.logoutAll(req.user.publicId, meta);
      clearRefreshTokenCookie(res);

      res.status(200).json({
        success: true,
        data: {
          message: 'All active sessions have been revoked successfully.'
        },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getMe(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: req.user.toPublic(),
      meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
    });
  }
}
