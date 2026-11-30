import crypto from 'node:crypto';
import { RegisterRequest, LoginRequest, UserPublic } from '@techytally/contracts';
import { UserModel } from './user.model';
import { SessionModel } from './session.model';
import { hashPassword, verifyPassword } from '../../shared/password';
import { signAccessToken } from '../../shared/jwt';
import { generateOpaqueRefreshToken, parseRefreshToken, hashToken } from '../../shared/token';
import { generatePublicId } from '../../shared/id';
import { AuditService } from '../audit/audit.service';
import { env } from '../../config/env';
import { withTransaction } from '../../database';

export interface RequestMetadata {
  ipAddress?: string;
  userAgent?: string;
}

export interface AuthResult {
  user: UserPublic;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RefreshResult {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class AuthService {
  /**
   * Registers a new user with secure password hashing.
   */
  public static async register(input: RegisterRequest, meta: RequestMetadata): Promise<AuthResult> {
    const emailNormalized = input.email.trim().toLowerCase();

    // Prevent duplicate registrations
    const existing = await UserModel.findOne({ emailNormalized });
    if (existing) {
      throw new Error('EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = await hashPassword(input.password);
    const preferredLanguage = input.preferredLanguage || 'bn';

    const user = await UserModel.create({
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      emailNormalized,
      passwordHash,
      preferredLanguage,
      status: 'active'
    });

    // Create session
    const sessionPublicId = generatePublicId('ses');
    const familyId = crypto.randomUUID();
    const refreshMaterial = generateOpaqueRefreshToken(sessionPublicId);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + env.JWT_REFRESH_EXPIRY_DAYS);

    await SessionModel.create({
      publicId: sessionPublicId,
      userId: user._id,
      userPublicId: user.publicId,
      refreshTokenHash: refreshMaterial.tokenHash,
      familyId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      expiresAt
    });

    const { token: accessToken, expiresInSeconds } = signAccessToken({
      sub: user.publicId,
      email: user.emailNormalized,
      preferredLanguage: user.preferredLanguage
    });

    await AuditService.record({
      eventType: 'AUTH.USER_REGISTERED',
      actor: {
        userId: user.publicId,
        userEmail: user.emailNormalized,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent
      },
      target: {
        entityType: 'User',
        entityId: user.publicId
      },
      status: 'SUCCESS'
    });

    return {
      user: user.toPublic(),
      accessToken,
      refreshToken: refreshMaterial.rawToken,
      expiresIn: expiresInSeconds
    };
  }

  /**
   * Authenticates user credentials with protection against account enumeration.
   */
  public static async login(input: LoginRequest, meta: RequestMetadata): Promise<AuthResult> {
    const emailNormalized = input.email.trim().toLowerCase();

    // Query user including passwordHash (which is select: false by default)
    const user = await UserModel.findOne({ emailNormalized }).select('+passwordHash');

    if (!user) {
      // Record failure without disclosing non-existence of account
      await AuditService.record({
        eventType: 'AUTH.LOGIN_FAILURE',
        actor: {
          userEmail: emailNormalized,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent
        },
        details: { reason: 'ACCOUNT_NOT_FOUND' },
        status: 'FAILURE'
      });
      throw new Error('INVALID_CREDENTIALS');
    }

    if (user.status === 'suspended') {
      await AuditService.record({
        eventType: 'AUTH.LOGIN_FAILURE',
        actor: {
          userId: user.publicId,
          userEmail: emailNormalized,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent
        },
        details: { reason: 'ACCOUNT_SUSPENDED' },
        status: 'FAILURE'
      });
      throw new Error('ACCOUNT_SUSPENDED');
    }

    const isValidPassword = await verifyPassword(user.passwordHash, input.password);
    if (!isValidPassword) {
      await AuditService.record({
        eventType: 'AUTH.LOGIN_FAILURE',
        actor: {
          userId: user.publicId,
          userEmail: emailNormalized,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent
        },
        details: { reason: 'PASSWORD_MISMATCH' },
        status: 'FAILURE'
      });
      throw new Error('INVALID_CREDENTIALS');
    }

    // Update lastLoginAt
    user.lastLoginAt = new Date();
    await user.save();

    // Create session with new family ID
    const sessionPublicId = generatePublicId('ses');
    const familyId = crypto.randomUUID();
    const refreshMaterial = generateOpaqueRefreshToken(sessionPublicId);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + env.JWT_REFRESH_EXPIRY_DAYS);

    await SessionModel.create({
      publicId: sessionPublicId,
      userId: user._id,
      userPublicId: user.publicId,
      refreshTokenHash: refreshMaterial.tokenHash,
      familyId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      expiresAt
    });

    const { token: accessToken, expiresInSeconds } = signAccessToken({
      sub: user.publicId,
      email: user.emailNormalized,
      preferredLanguage: user.preferredLanguage
    });

    await AuditService.record({
      eventType: 'AUTH.LOGIN_SUCCESS',
      actor: {
        userId: user.publicId,
        userEmail: user.emailNormalized,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent
      },
      target: {
        entityType: 'User',
        entityId: user.publicId
      },
      status: 'SUCCESS'
    });

    return {
      user: user.toPublic(),
      accessToken,
      refreshToken: refreshMaterial.rawToken,
      expiresIn: expiresInSeconds
    };
  }

  /**
   * Rotates refresh tokens and detects reuse attacks.
   */
  public static async refresh(rawToken: string, meta: RequestMetadata): Promise<RefreshResult> {
    const parsed = parseRefreshToken(rawToken);
    if (!parsed) {
      throw new Error('INVALID_REFRESH_TOKEN');
    }

    const session = await SessionModel.findOne({ publicId: parsed.sessionPublicId });
    if (!session) {
      throw new Error('SESSION_NOT_FOUND');
    }

    // Check expiry
    if (session.expiresAt.getTime() <= Date.now()) {
      throw new Error('SESSION_EXPIRED');
    }

    // REUSE DETECTION: If session was already marked revoked and is presented again,
    // a token theft or replay attack has occurred. Revoke all sessions in this family!
    if (session.isRevoked) {
      await SessionModel.updateMany(
        { familyId: session.familyId, isRevoked: false },
        {
          isRevoked: true,
          revokedAt: new Date(),
          revocationReason: 'TOKEN_REUSE_DETECTED'
        }
      );

      await AuditService.record({
        eventType: 'AUTH.REFRESH_TOKEN_REUSE_DETECTED',
        actor: {
          userId: session.userPublicId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent
        },
        details: {
          familyId: session.familyId,
          sessionPublicId: session.publicId
        },
        status: 'FAILURE'
      });

      throw new Error('TOKEN_REUSE_DETECTED');
    }

    // Validate hash of provided secret
    const calculatedHash = hashToken(parsed.secret);
    if (calculatedHash !== session.refreshTokenHash) {
      throw new Error('INVALID_REFRESH_TOKEN_SECRET');
    }

    // Find user
    const user = await UserModel.findById(session.userId);
    if (!user || user.status === 'suspended') {
      throw new Error('USER_UNAVAILABLE');
    }

    // Atomic session rotation:
    // Revoke old session and issue replacement session in same family
    const nextSessionPublicId = generatePublicId('ses');
    const nextRefreshMaterial = generateOpaqueRefreshToken(nextSessionPublicId);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + env.JWT_REFRESH_EXPIRY_DAYS);

    await withTransaction(async (dbSession) => {
      // 1. Mark current session as rotated
      session.isRevoked = true;
      session.revokedAt = new Date();
      session.revocationReason = 'ROTATED';
      await session.save({ session: dbSession });

      // 2. Create new session inheriting familyId
      await SessionModel.create(
        [
          {
            publicId: nextSessionPublicId,
            userId: user._id,
            userPublicId: user.publicId,
            refreshTokenHash: nextRefreshMaterial.tokenHash,
            familyId: session.familyId,
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
            expiresAt
          }
        ],
        { session: dbSession }
      );
    });

    const { token: accessToken, expiresInSeconds } = signAccessToken({
      sub: user.publicId,
      email: user.emailNormalized,
      preferredLanguage: user.preferredLanguage
    });

    return {
      accessToken,
      refreshToken: nextRefreshMaterial.rawToken,
      expiresIn: expiresInSeconds
    };
  }

  /**
   * Revokes the current session.
   */
  public static async logout(rawToken: string | undefined, userPublicId: string, meta: RequestMetadata): Promise<void> {
    if (rawToken) {
      const parsed = parseRefreshToken(rawToken);
      if (parsed) {
        await SessionModel.updateOne(
          { publicId: parsed.sessionPublicId },
          {
            isRevoked: true,
            revokedAt: new Date(),
            revocationReason: 'USER_LOGOUT'
          }
        );
      }
    }

    await AuditService.record({
      eventType: 'AUTH.SESSION_REVOKED',
      actor: {
        userId: userPublicId !== 'anonymous' ? userPublicId : undefined,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent
      },
      status: 'SUCCESS'
    });
  }

  /**
   * Revokes all active sessions for a user across all devices.
   */
  public static async logoutAll(userPublicId: string, meta: RequestMetadata): Promise<void> {
    await SessionModel.updateMany(
      { userPublicId, isRevoked: false },
      {
        isRevoked: true,
        revokedAt: new Date(),
        revocationReason: 'USER_LOGOUT_ALL'
      }
    );

    await AuditService.record({
      eventType: 'AUTH.LOGOUT_ALL',
      actor: {
        userId: userPublicId,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent
      },
      status: 'SUCCESS'
    });
  }
}
