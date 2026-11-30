import { Router } from 'express';
import { MessagingController } from './messaging.controller';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';

export const messagingRouter = Router();

// Templates
messagingRouter.get(
  '/businesses/:businessId/message-templates',
  requireAuth,
  requireTenant(BusinessPermission.MESSAGING_READ),
  MessagingController.listTemplates
);

messagingRouter.post(
  '/businesses/:businessId/message-templates',
  requireAuth,
  requireTenant(BusinessPermission.MESSAGING_MANAGE),
  MessagingController.createTemplate
);

messagingRouter.get(
  '/businesses/:businessId/message-templates/:templateId',
  requireAuth,
  requireTenant(BusinessPermission.MESSAGING_READ),
  MessagingController.getTemplateById
);

messagingRouter.patch(
  '/businesses/:businessId/message-templates/:templateId',
  requireAuth,
  requireTenant(BusinessPermission.MESSAGING_MANAGE),
  MessagingController.updateTemplate
);

// Communication Audit History
messagingRouter.post(
  '/businesses/:businessId/communications/share-link',
  requireAuth,
  requireTenant(BusinessPermission.MESSAGING_MANAGE),
  MessagingController.generateShareLink
);

messagingRouter.get(
  '/businesses/:businessId/communications',
  requireAuth,
  requireTenant(BusinessPermission.MESSAGING_READ),
  MessagingController.listCommunications
);

messagingRouter.get(
  '/businesses/:businessId/communications/:id',
  requireAuth,
  requireTenant(BusinessPermission.MESSAGING_READ),
  MessagingController.getCommunicationById
);
