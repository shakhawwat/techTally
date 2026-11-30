import { Router } from 'express';
import { BusinessController } from './business.controller';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';

export const businessRouter = Router();

// Create new business (caller becomes Owner)
businessRouter.post('/businesses', requireAuth, BusinessController.create);

// List businesses where user is an active member
businessRouter.get('/businesses', requireAuth, BusinessController.list);

// Get specific business details (must be active member with view permission)
businessRouter.get(
  '/businesses/:businessId',
  requireAuth,
  requireTenant(BusinessPermission.BUSINESS_VIEW),
  BusinessController.getById
);

// Update business details (must be active member with manage permission)
businessRouter.patch(
  '/businesses/:businessId',
  requireAuth,
  requireTenant(BusinessPermission.BUSINESS_MANAGE),
  BusinessController.update
);

// Get my membership & permissions in this business
businessRouter.get(
  '/businesses/:businessId/members/me',
  requireAuth,
  requireTenant(BusinessPermission.BUSINESS_VIEW),
  BusinessController.getMyMembership
);
