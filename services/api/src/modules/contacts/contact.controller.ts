import { Request, Response, NextFunction } from 'express';
import { createContactSchema, updateContactSchema } from './contact.validation';
import { ContactService } from './contact.service';

export class ContactController {
  public static async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = createContactSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid contact creation input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      };

      const contact = await ContactService.createContact(businessId, parsed.data, user.publicId, meta);

      const responseData = {
        ...contact,
        name: contact.displayName,
        contact
      };

      res.status(201).json({
        success: true,
        data: responseData,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { contactType, status, search, page, limit } = req.query;

      const result = await ContactService.listContacts(businessId, {
        contactType: typeof contactType === 'string' ? contactType : undefined,
        status: typeof status === 'string' ? status : undefined,
        search: typeof search === 'string' ? search : undefined,
        page: typeof page === 'string' ? parseInt(page, 10) : undefined,
        limit: typeof limit === 'string' ? parseInt(limit, 10) : undefined
      });

      res.status(200).json({
        success: true,
        data: {
          ...result,
          items: result.contacts
        },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { contactId } = req.params;

      if (!contactId) {
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_CONTACT_ID', message: 'Contact ID parameter is required.' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const contact = await ContactService.getContactById(businessId, contactId);

      if (!contact) {
        res.status(404).json({
          success: false,
          error: { code: 'CONTACT_NOT_FOUND', message: `Contact ${contactId} not found in this business.` },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: { contact },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { contactId } = req.params;
      const user = req.user!;

      if (!contactId) {
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_CONTACT_ID', message: 'Contact ID parameter is required.' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const parsed = updateContactSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid contact update input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      };

      const contact = await ContactService.updateContact(
        businessId,
        contactId,
        parsed.data,
        user.publicId,
        meta
      );

      res.status(200).json({
        success: true,
        data: { contact },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err: any) {
      if (err.message && err.message.includes('CONTACT_NOT_FOUND')) {
        res.status(404).json({
          success: false,
          error: { code: 'CONTACT_NOT_FOUND', message: err.message },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }
      next(err);
    }
  }

  public static async archive(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { contactId } = req.params;
      const user = req.user!;

      if (!contactId) {
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_CONTACT_ID', message: 'Contact ID parameter is required.' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = {
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      };

      const contact = await ContactService.archiveContact(businessId, contactId, user.publicId, meta);

      res.status(200).json({
        success: true,
        data: { contact },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err: any) {
      if (err.message && err.message.includes('CONTACT_NOT_FOUND')) {
        res.status(404).json({
          success: false,
          error: { code: 'CONTACT_NOT_FOUND', message: err.message },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }
      next(err);
    }
  }
}
