import { Request, Response, NextFunction } from 'express';
import { BusinessPermission, ROLE_PERMISSIONS } from '@techytally/contracts';
import { BusinessMembershipModel } from '../modules/businesses/membership.model';
import { AuditService } from '../modules/audit/audit.service';

/**
 * Tenant authorization middleware.
 * Enforces business context extraction, active membership verification, and role-based permissions.
 */
export function requireTenant(requiredPermission?: BusinessPermission) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const user = req.user;
    if (!user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required before tenant authorization.'
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    // Extract businessId from param, header, body, or query
    const rawBusinessId =
      req.params.businessId ||
      req.headers['x-business-id'] ||
      (req.body && req.body.businessId) ||
      req.query.businessId;

    const businessId = typeof rawBusinessId === 'string' ? rawBusinessId.trim() : undefined;

    if (!businessId || !businessId.startsWith('biz_')) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_BUSINESS_ID',
          message: 'A valid business identifier (biz_*) must be specified.'
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    // Find user's membership for this specific business
    const membership = await BusinessMembershipModel.findOne({
      businessPublicId: businessId,
      userPublicId: user.publicId
    });

    if (!membership) {
      // Record unauthorized access attempt for forensic monitoring
      await AuditService.record({
        eventType: 'SECURITY.UNAUTHORIZED_ACCESS',
        actor: {
          userId: user.publicId,
          userEmail: user.email,
          ipAddress: req.ip,
          userAgent: req.headers['user-agent']
        },
        target: {
          businessId,
          entityType: 'Business'
        },
        details: {
          path: req.originalUrl,
          method: req.method,
          reason: 'NO_MEMBERSHIP'
        },
        status: 'FAILURE'
      });

      res.status(403).json({
        success: false,
        error: {
          code: 'TENANT_ACCESS_DENIED',
          message: 'You do not have access to this business.'
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    if (membership.status !== 'active') {
      res.status(403).json({
        success: false,
        error: {
          code: 'MEMBERSHIP_SUSPENDED',
          message: 'Your membership for this business is currently suspended.'
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    // Check specific permission if required
    const permissions = ROLE_PERMISSIONS[membership.role] || [];
    if (requiredPermission && !permissions.includes(requiredPermission)) {
      await AuditService.record({
        eventType: 'SECURITY.UNAUTHORIZED_ACCESS',
        actor: {
          userId: user.publicId,
          userEmail: user.email,
          ipAddress: req.ip,
          userAgent: req.headers['user-agent']
        },
        target: {
          businessId,
          entityType: 'Business'
        },
        details: {
          path: req.originalUrl,
          method: req.method,
          role: membership.role,
          requiredPermission,
          reason: 'INSUFFICIENT_ROLE_PERMISSIONS'
        },
        status: 'FAILURE'
      });

      res.status(403).json({
        success: false,
        error: {
          code: 'INSUFFICIENT_PERMISSIONS',
          message: 'You do not have permission to perform this action in this business.'
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    // Attach validated tenant context
    req.tenant = {
      businessId,
      role: membership.role,
      permissions
    };

    next();
  };
}
