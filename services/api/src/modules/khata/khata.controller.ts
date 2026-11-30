import { Request, Response, NextFunction } from 'express';
import {
  creditSaleSchema,
  customerCollectionSchema,
  creditPurchaseSchema,
  supplierPaymentSchema,
  openingBalanceSchema,
  reverseKhataSchema
} from './khata.validation';
import { KhataService } from './khata.service';
import { KhataTransactionModel } from './khata-transaction.model';

export class KhataController {
  public static async recordCreditSale(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = creditSaleSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid credit sale input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const transaction = await KhataService.recordCreditSale(businessId, parsed.data, user.publicId, meta);

      res.status(201).json({
        success: true,
        data: { transaction },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async recordCustomerCollection(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = customerCollectionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid collection input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const transaction = await KhataService.recordCustomerCollection(businessId, parsed.data, user.publicId, meta);

      res.status(201).json({
        success: true,
        data: { transaction },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async recordCreditPurchase(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = creditPurchaseSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid credit purchase input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const transaction = await KhataService.recordCreditPurchase(businessId, parsed.data, user.publicId, meta);

      res.status(201).json({
        success: true,
        data: { transaction },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async recordSupplierPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = supplierPaymentSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid supplier payment input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const transaction = await KhataService.recordSupplierPayment(businessId, parsed.data, user.publicId, meta);

      res.status(201).json({
        success: true,
        data: { transaction },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async recordOpeningBalance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = openingBalanceSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid opening balance input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const transaction = await KhataService.recordOpeningBalance(businessId, parsed.data, user.publicId, meta);

      res.status(201).json({
        success: true,
        data: { transaction },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async reverseTransaction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = reverseKhataSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid reversal input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const transaction = await KhataService.reverseKhataTransaction(businessId, parsed.data, user.publicId, meta);

      res.status(200).json({
        success: true,
        data: { transaction },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getContactBalance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { contactId } = req.params;

      if (!contactId) {
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_CONTACT_ID', message: 'contactId parameter is required.' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const balance = await KhataService.getContactBalance(businessId, contactId);

      res.status(200).json({
        success: true,
        data: { balance },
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

  public static async getContactStatement(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { contactId } = req.params;
      const { fromDate, toDate } = req.query;

      if (!contactId) {
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_CONTACT_ID', message: 'contactId parameter is required.' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const statement = await KhataService.getContactStatement(businessId, contactId, {
        fromDate: typeof fromDate === 'string' ? fromDate : undefined,
        toDate: typeof toDate === 'string' ? toDate : undefined
      });

      const responseData = {
        ...statement,
        statement,
        entries: statement.entries,
        openingBalanceMinor: statement.openingBalance,
        totalDebitsMinor: statement.totalDebit,
        totalCreditsMinor: statement.totalCredit,
        closingBalanceMinor: statement.closingBalance
      };

      res.status(200).json({
        success: true,
        data: responseData,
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

  public static async getSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const summary = await KhataService.getKhataSummary(businessId);

      const responseData = {
        ...summary,
        summary,
        totalReceivableMinor: summary.totalReceivables,
        totalPayableMinor: summary.totalPayables,
        netBalanceMinor: summary.netBalance,
        activeContactsCount: summary.customerCount + summary.supplierCount
      };

      res.status(200).json({
        success: true,
        data: responseData,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async listTransactions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { contactId, transactionType, page = '1', limit = '20' } = req.query;

      const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 20));
      const skip = (pageNum - 1) * limitNum;

      const filter: Record<string, any> = { businessPublicId: businessId };
      if (contactId && typeof contactId === 'string') {
        filter.contactPublicId = contactId;
      }
      if (transactionType && typeof transactionType === 'string') {
        filter.transactionType = transactionType;
      }

      const [total, transactions] = await Promise.all([
        KhataTransactionModel.countDocuments(filter),
        KhataTransactionModel.find(filter)
          .sort({ transactionDate: -1, entryNumber: -1 })
          .skip(skip)
          .limit(limitNum)
      ]);

      res.status(200).json({
        success: true,
        data: {
          transactions: transactions.map((t) => t.toPublic()),
          pagination: {
            total,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(total / limitNum)
          }
        },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }
}
