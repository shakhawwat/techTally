import { Request, Response, NextFunction } from 'express';
import { createBusinessSchema, updateBusinessSchema } from './business.validation';
import { BusinessService } from './business.service';

export class BusinessController {
  public static async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const parsed = createBusinessSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid business creation input',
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

      const result = await BusinessService.createBusiness(parsed.data, req.user, meta);

      res.status(201).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const businesses = await BusinessService.listUserBusinesses(req.user.publicId);

      res.status(200).json({
        success: true,
        data: {
          items: businesses,
          businesses,
          total: businesses.length
        },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.params.businessId || '';
      const business = await BusinessService.getBusinessById(businessId);

      res.status(200).json({
        success: true,
        data: business,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'BUSINESS_NOT_FOUND') {
        res.status(404).json({
          success: false,
          error: { code: 'BUSINESS_NOT_FOUND', message: 'Business not found' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }
      next(err);
    }
  }

  public static async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const businessId = req.params.businessId || '';
      const parsed = updateBusinessSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid business update input',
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

      const updated = await BusinessService.updateBusiness(businessId, parsed.data, req.user, meta);

      res.status(200).json({
        success: true,
        data: updated,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'BUSINESS_NOT_FOUND') {
        res.status(404).json({
          success: false,
          error: { code: 'BUSINESS_NOT_FOUND', message: 'Business not found' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }
      next(err);
    }
  }

  public static async getMyMembership(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const businessId = req.params.businessId || '';
      const membership = await BusinessService.getMembership(businessId, req.user.publicId);

      res.status(200).json({
        success: true,
        data: membership,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'MEMBERSHIP_NOT_FOUND') {
        res.status(404).json({
          success: false,
          error: { code: 'MEMBERSHIP_NOT_FOUND', message: 'Membership not found' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }
      next(err);
    }
  }
}
