import { Request, Response } from 'express';
import { BusinessSettingsService } from './business-settings.service';

export class BusinessSettingsController {
  public static async get(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId as string;
      const settings = await BusinessSettingsService.getSettings(businessId);

      res.status(200).json({
        success: true,
        data: settings,
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: {
          code: 'GET_SETTINGS_ERROR',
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
      const userPublicId = (req as any).user?.publicId;
      const ipAddress = req.ip || req.socket.remoteAddress;
      const userAgent = req.headers['user-agent'];

      const settings = await BusinessSettingsService.updateSettings(
        businessId,
        userPublicId,
        req.body,
        { ipAddress, userAgent }
      );

      res.status(200).json({
        success: true,
        data: settings,
        meta: {
          requestId: req.headers['x-request-id']?.toString() || '',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: {
          code: 'UPDATE_SETTINGS_ERROR',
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
