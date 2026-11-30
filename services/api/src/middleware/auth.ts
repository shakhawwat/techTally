import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../shared/jwt';
import { UserModel } from '../modules/auth/user.model';

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  let token: string | undefined;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  } else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  if (!token) {
    res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication credentials are required to access this resource.'
      },
      meta: {
        requestId: req.id || 'system',
        timestamp: new Date().toISOString()
      }
    });
    return;
  }

  try {
    const payload = verifyAccessToken(token);

    const user = await UserModel.findOne({ publicId: payload.sub });
    if (!user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'The user associated with this token no longer exists.'
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    if (user.status === 'suspended') {
      res.status(403).json({
        success: false,
        error: {
          code: 'ACCOUNT_SUSPENDED',
          message: 'Your user account has been suspended. Please contact support.'
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    req.user = user;
    next();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const code = msg.includes('jwt expired') ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';

    res.status(401).json({
      success: false,
      error: {
        code,
        message: code === 'TOKEN_EXPIRED'
          ? 'Your access token has expired. Please refresh your session.'
          : 'Invalid authentication token provided.'
      },
      meta: {
        requestId: req.id || 'system',
        timestamp: new Date().toISOString()
      }
    });
  }
}
