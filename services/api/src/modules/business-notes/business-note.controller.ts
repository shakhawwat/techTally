import { Request, Response } from 'express';
import { BusinessNoteService } from './business-note.service';
import { NoteCategory, NoteStatus } from '@techytally/contracts';

export class BusinessNoteController {
  public static async create(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const userPublicId = (req as any).user?.publicId;

      const note = await BusinessNoteService.createNote(businessId, userPublicId, req.body);
      res.status(201).json({
        success: true,
        data: note,
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'CREATE_NOTE_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  public static async list(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const { category, status, search, isPinned, limit, skip } = req.query;

      const result = await BusinessNoteService.listNotes(businessId, {
        category: category as NoteCategory | undefined,
        status: status as NoteStatus | undefined,
        search: search?.toString(),
        isPinned: isPinned !== undefined ? isPinned === 'true' : undefined,
        limit: limit ? parseInt(limit.toString(), 10) : undefined,
        skip: skip ? parseInt(skip.toString(), 10) : undefined
      });

      res.status(200).json({
        success: true,
        data: result.notes,
        total: result.total,
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'LIST_NOTES_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  public static async getById(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const noteId = req.params.noteId as string;

      const note = await BusinessNoteService.getNoteById(businessId, noteId);
      res.status(200).json({
        success: true,
        data: note,
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      const statusCode = err.message.includes('NOT_FOUND') ? 404 : 400;
      res.status(statusCode).json({
        success: false,
        error: {
          code: 'GET_NOTE_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  public static async update(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const noteId = req.params.noteId as string;
      const userPublicId = (req as any).user?.publicId;

      const note = await BusinessNoteService.updateNote(businessId, noteId, userPublicId, req.body);
      res.status(200).json({
        success: true,
        data: note,
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      const statusCode = err.message.includes('NOT_FOUND') ? 404 : 400;
      res.status(statusCode).json({
        success: false,
        error: {
          code: 'UPDATE_NOTE_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  public static async archive(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const noteId = req.params.noteId as string;
      const userPublicId = (req as any).user?.publicId;

      const note = await BusinessNoteService.archiveNote(businessId, noteId, userPublicId);
      res.status(200).json({
        success: true,
        data: note,
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      const statusCode = err.message.includes('NOT_FOUND') ? 404 : 400;
      res.status(statusCode).json({
        success: false,
        error: {
          code: 'ARCHIVE_NOTE_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  public static async importNotes(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const userPublicId = (req as any).user?.publicId;
      const notes = req.body.notes || [];

      const result = await BusinessNoteService.importNotes(businessId, userPublicId, notes);
      res.status(200).json({
        success: true,
        data: result,
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'IMPORT_NOTES_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }
}
