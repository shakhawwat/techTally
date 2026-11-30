import { Router } from 'express';
import { BusinessSettingsController } from './business-settings.controller';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';

export const businessSettingsRouter = Router();

// Get business settings
businessSettingsRouter.get(
  '/businesses/:businessId/settings',
  requireAuth,
  requireTenant(BusinessPermission.BUSINESS_SETTINGS_READ),
  BusinessSettingsController.get
);

// Update business settings
businessSettingsRouter.patch(
  '/businesses/:businessId/settings',
  requireAuth,
  requireTenant(BusinessPermission.BUSINESS_SETTINGS_MANAGE),
  BusinessSettingsController.update
);
