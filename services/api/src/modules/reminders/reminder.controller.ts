import { Request, Response } from 'express';
import { ReminderService } from './reminder.service';
import { ReminderChannel, ReminderStatus } from '@techytally/contracts';

export class ReminderController {
  public static async preview(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const preview = await ReminderService.previewReminders(businessId, req.body);
      res.status(200).json({
        success: true,
        data: preview,
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'PREVIEW_REMINDER_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  public static async create(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const userPublicId = (req as any).user?.publicId;

      const reminder = await ReminderService.createReminder(businessId, userPublicId, req.body);
      res.status(201).json({
        success: true,
        data: reminder,
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      const isIntegrationRequired = err.message.includes('INTEGRATION_REQUIRED');
      res.status(isIntegrationRequired ? 503 : 400).json({
        success: false,
        error: {
          code: isIntegrationRequired ? 'INTEGRATION_REQUIRED' : 'CREATE_REMINDER_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  public static async createCampaign(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const userPublicId = (req as any).user?.publicId;

      const campaign = await ReminderService.createGroupCampaign(businessId, userPublicId, req.body);
      res.status(201).json({
        success: true,
        data: campaign,
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'CAMPAIGN_ERROR',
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
      const { contactId, channel, status, limit, skip } = req.query;

      const result = await ReminderService.listReminders(businessId, {
        contactId: contactId?.toString(),
        channel: channel as ReminderChannel | undefined,
        status: status as ReminderStatus | undefined,
        limit: limit ? parseInt(limit.toString(), 10) : undefined,
        skip: skip ? parseInt(skip.toString(), 10) : undefined
      });

      res.status(200).json({
        success: true,
        data: result.reminders,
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
          code: 'LIST_REMINDERS_ERROR',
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
      const reminderId = req.params.reminderId as string;

      const reminder = await ReminderService.getReminderById(businessId, reminderId);
      res.status(200).json({
        success: true,
        data: reminder,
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
          code: 'GET_REMINDER_ERROR',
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
