import { Router } from 'express';
import { ContactController } from './contact.controller';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';

export const contactRouter = Router();

// Create customer or supplier
contactRouter.post(
  '/businesses/:businessId/contacts',
  requireAuth,
  requireTenant(BusinessPermission.CONTACTS_MANAGE),
  ContactController.create
);

// List contacts with search and pagination
contactRouter.get(
  '/businesses/:businessId/contacts',
  requireAuth,
  requireTenant(BusinessPermission.CONTACTS_READ),
  ContactController.list
);

// Get contact profile
contactRouter.get(
  '/businesses/:businessId/contacts/:contactId',
  requireAuth,
  requireTenant(BusinessPermission.CONTACTS_READ),
  ContactController.getById
);

// Update permitted contact information
contactRouter.patch(
  '/businesses/:businessId/contacts/:contactId',
  requireAuth,
  requireTenant(BusinessPermission.CONTACTS_MANAGE),
  ContactController.update
);

// Archive contact without deleting financial history
contactRouter.post(
  '/businesses/:businessId/contacts/:contactId/archive',
  requireAuth,
  requireTenant(BusinessPermission.CONTACTS_MANAGE),
  ContactController.archive
);

contactRouter.delete(
  '/businesses/:businessId/contacts/:contactId',
  requireAuth,
  requireTenant(BusinessPermission.CONTACTS_MANAGE),
  ContactController.archive
);
