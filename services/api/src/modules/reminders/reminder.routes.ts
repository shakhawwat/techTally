import { Router } from 'express';
import { ReminderController } from './reminder.controller';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';

export const reminderRouter = Router();

// Preview reminders (read-only, no SMS sent)
reminderRouter.post(
  '/businesses/:businessId/reminders/preview',
  requireAuth,
  requireTenant(BusinessPermission.REMINDERS_READ),
  ReminderController.preview
);

// Create single reminder
reminderRouter.post(
  '/businesses/:businessId/reminders',
  requireAuth,
  requireTenant(BusinessPermission.REMINDERS_SEND),
  ReminderController.create
);

// Create group reminder campaign
reminderRouter.post(
  '/businesses/:businessId/reminders/campaigns',
  requireAuth,
  requireTenant(BusinessPermission.REMINDERS_SEND),
  ReminderController.createCampaign
);
reminderRouter.post(
  '/businesses/:businessId/reminders/group',
  requireAuth,
  requireTenant(BusinessPermission.REMINDERS_SEND),
  ReminderController.createCampaign
);

// List reminders
reminderRouter.get(
  '/businesses/:businessId/reminders',
  requireAuth,
  requireTenant(BusinessPermission.REMINDERS_READ),
  ReminderController.list
);

// Get single reminder details
reminderRouter.get(
  '/businesses/:businessId/reminders/:reminderId',
  requireAuth,
  requireTenant(BusinessPermission.REMINDERS_READ),
  ReminderController.getById
);
