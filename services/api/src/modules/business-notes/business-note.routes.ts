import { Router } from 'express';
import { BusinessNoteController } from './business-note.controller';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';

export const businessNoteRouter = Router();

// Create business note
businessNoteRouter.post(
  '/businesses/:businessId/notes',
  requireAuth,
  requireTenant(BusinessPermission.NOTES_MANAGE),
  BusinessNoteController.create
);

// List and search business notes
businessNoteRouter.get(
  '/businesses/:businessId/notes',
  requireAuth,
  requireTenant(BusinessPermission.NOTES_READ),
  BusinessNoteController.list
);

// Idempotent import of client-side notes
businessNoteRouter.post(
  '/businesses/:businessId/notes/import',
  requireAuth,
  requireTenant(BusinessPermission.NOTES_MANAGE),
  BusinessNoteController.importNotes
);

// Get single note
businessNoteRouter.get(
  '/businesses/:businessId/notes/:noteId',
  requireAuth,
  requireTenant(BusinessPermission.NOTES_READ),
  BusinessNoteController.getById
);

// Update note
businessNoteRouter.patch(
  '/businesses/:businessId/notes/:noteId',
  requireAuth,
  requireTenant(BusinessPermission.NOTES_MANAGE),
  BusinessNoteController.update
);

// Archive note
businessNoteRouter.post(
  '/businesses/:businessId/notes/:noteId/archive',
  requireAuth,
  requireTenant(BusinessPermission.NOTES_MANAGE),
  BusinessNoteController.archive
);
