import { Request, Response } from 'express';
import { MessagingService } from './messaging.service';
import {
  TemplateType,
  TemplateLanguage,
  CommunicationChannel,
  CommunicationStatus
} from '@techytally/contracts';

export class MessagingController {
  // Templates
  public static async listTemplates(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const { type, language } = req.query;

      const templates = await MessagingService.listTemplates(businessId, {
        type: type as TemplateType | undefined,
        language: language as TemplateLanguage | undefined
      });

      res.status(200).json({
        success: true,
        data: templates,
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'LIST_TEMPLATES_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  public static async getTemplateById(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const templateId = req.params.templateId as string;

      const template = await MessagingService.getTemplateById(businessId, templateId);
      res.status(200).json({
        success: true,
        data: template,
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
          code: 'GET_TEMPLATE_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  public static async createTemplate(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;

      const template = await MessagingService.createTemplate(businessId, req.body);
      res.status(201).json({
        success: true,
        data: template,
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'CREATE_TEMPLATE_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  public static async updateTemplate(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const templateId = req.params.templateId as string;

      const template = await MessagingService.updateTemplate(businessId, templateId, req.body);
      res.status(200).json({
        success: true,
        data: template,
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
          code: 'UPDATE_TEMPLATE_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  // Communications History
  public static async listCommunications(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const { contactId, channel, status, limit, skip } = req.query;

      const result = await MessagingService.listCommunications(businessId, {
        contactPublicId: contactId?.toString(),
        channel: channel as CommunicationChannel | undefined,
        status: status as CommunicationStatus | undefined,
        limit: limit ? parseInt(limit.toString(), 10) : undefined,
        skip: skip ? parseInt(skip.toString(), 10) : undefined
      });

      res.status(200).json({
        success: true,
        data: result.communications,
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
          code: 'LIST_COMMUNICATIONS_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  public static async getCommunicationById(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const id = req.params.id as string;

      const record = await MessagingService.getCommunicationById(businessId, id);
      res.status(200).json({
        success: true,
        data: record,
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
          code: 'GET_COMMUNICATION_ERROR',
          message: err.message
        },
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    }
  }

  public static async generateShareLink(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const userPublicId = (req as any).user?.publicId || 'usr_system';
      const { contactId, contactName, recipientPhone, messageContent } = req.body;

      if (!recipientPhone || !messageContent) {
        throw new Error('MISSING_FIELDS: recipientPhone and messageContent are required.');
      }

      const result = await MessagingService.generateWhatsAppShareLink(
        businessId,
        contactId || 'unknown',
        contactName || 'Customer',
        recipientPhone,
        messageContent,
        userPublicId
      );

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
          code: 'GENERATE_SHARE_LINK_ERROR',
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
