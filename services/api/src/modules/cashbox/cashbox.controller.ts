import { Request, Response, NextFunction } from 'express';
import {
  openSessionSchema,
  closeSessionSchema,
  cashIncomeSchema,
  cashExpenseSchema,
  ownerCapitalSchema,
  cashTransferSchema,
  reverseVoucherSchema
} from './cashbox.validation';
import { CashboxService } from './cashbox.service';

export class CashboxController {
  public static async getSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const summary = await CashboxService.getCashboxSummary(businessId);

      res.status(200).json({
        success: true,
        data: summary,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getTransactions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;

      const result = await CashboxService.getCashTransactions(businessId, {
        startDate,
        endDate,
        page,
        limit
      });

      res.status(200).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async openSession(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = openSessionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid open session input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const session = await CashboxService.openSession({
        businessPublicId: businessId,
        openingCountedPoisha: parsed.data.openingCountedPoisha,
        openingNotes: parsed.data.openingNotes,
        createdByUserPublicId: user.publicId,
        auditMetadata: meta
      });

      res.status(201).json({
        success: true,
        data: { session },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async closeSession(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = closeSessionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid close session input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const session = await CashboxService.closeSession({
        businessPublicId: businessId,
        sessionId: req.params.sessionId,
        closingCountedPoisha: parsed.data.closingCountedPoisha,
        closingNotes: parsed.data.closingNotes,
        reconciliationNotes: parsed.data.reconciliationNotes,
        createdByUserPublicId: user.publicId,
        auditMetadata: meta
      });

      res.status(200).json({
        success: true,
        data: { session },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async recordCashIncome(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = cashIncomeSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid cash income input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const result = await CashboxService.recordCashIncome({
        businessPublicId: businessId,
        amountPoisha: parsed.data.amountPoisha,
        description: parsed.data.description,
        receiptNumber: parsed.data.receiptNumber,
        payerName: parsed.data.payerName,
        transactionDate: parsed.data.transactionDate,
        idempotencyKey: parsed.data.idempotencyKey,
        createdByUserPublicId: user.publicId,
        auditMetadata: meta
      });

      res.status(201).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async recordCashExpense(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = cashExpenseSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid cash expense input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const result = await CashboxService.recordCashExpense({
        businessPublicId: businessId,
        categoryCode: parsed.data.categoryCode,
        categoryPublicId: parsed.data.categoryPublicId,
        amountPoisha: parsed.data.amountPoisha,
        description: parsed.data.description,
        receiptNumber: parsed.data.receiptNumber,
        payeeName: parsed.data.payeeName,
        transactionDate: parsed.data.transactionDate,
        idempotencyKey: parsed.data.idempotencyKey,
        createdByUserPublicId: user.publicId,
        auditMetadata: meta
      });

      res.status(201).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async recordOwnerDeposit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = ownerCapitalSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid owner deposit input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const result = await CashboxService.recordOwnerDeposit({
        businessPublicId: businessId,
        amountPoisha: parsed.data.amountPoisha,
        description: parsed.data.description,
        transactionDate: parsed.data.transactionDate,
        idempotencyKey: parsed.data.idempotencyKey,
        createdByUserPublicId: user.publicId,
        auditMetadata: meta
      });

      res.status(201).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async recordOwnerWithdrawal(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = ownerCapitalSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid owner withdrawal input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const result = await CashboxService.recordOwnerWithdrawal({
        businessPublicId: businessId,
        amountPoisha: parsed.data.amountPoisha,
        description: parsed.data.description,
        transactionDate: parsed.data.transactionDate,
        idempotencyKey: parsed.data.idempotencyKey,
        createdByUserPublicId: user.publicId,
        auditMetadata: meta
      });

      res.status(201).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async recordTransfer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const user = req.user!;

      const parsed = cashTransferSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid transfer input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const result = await CashboxService.recordTransfer({
        businessPublicId: businessId,
        direction: parsed.data.direction,
        amountPoisha: parsed.data.amountPoisha,
        description: parsed.data.description,
        referenceNumber: parsed.data.referenceNumber,
        transactionDate: parsed.data.transactionDate,
        idempotencyKey: parsed.data.idempotencyKey,
        createdByUserPublicId: user.publicId,
        auditMetadata: meta
      });

      res.status(201).json({
        success: true,
        data: result,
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
      const voucherPublicId = req.params.voucherId || req.body.voucherPublicId;

      const parsed = reverseVoucherSchema.safeParse({
        voucherPublicId,
        reason: req.body.reason,
        idempotencyKey: req.body.idempotencyKey
      });

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid reverse transaction input',
            details: parsed.error.flatten()
          },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const meta = { ipAddress: req.ip, userAgent: req.headers['user-agent'] };
      const result = await CashboxService.reverseCashTransaction({
        businessPublicId: businessId,
        voucherPublicId: parsed.data.voucherPublicId,
        reason: parsed.data.reason,
        createdByUserPublicId: user.publicId,
        idempotencyKey: parsed.data.idempotencyKey,
        auditMetadata: meta
      });

      res.status(200).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const categories = await CashboxService.getCategories(businessId);

      res.status(200).json({
        success: true,
        data: { categories },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getSessions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;

      const result = await CashboxService.getSessions(businessId, { limit, page });

      res.status(200).json({
        success: true,
        data: result,
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getCurrentSession(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const summary = await CashboxService.getCashboxSummary(businessId);

      res.status(200).json({
        success: true,
        data: { session: summary.activeSession },
        meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
      });
    } catch (err) {
      next(err);
    }
  }
}
