import { Request, Response, NextFunction } from 'express';
import { AccountingService } from './accounting.service';
import { AccountModel } from './account.model';
import { JournalEntryModel } from './journal-entry.model';

export class AccountingController {
  /**
   * GET /api/v1/businesses/:businessId/accounting/accounts
   * Lists all accounts belonging to the authorized tenant.
   */
  public static async listAccounts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { accountType, isActive } = req.query;

      const filter: Record<string, any> = { businessPublicId: businessId };
      if (accountType && typeof accountType === 'string') {
        filter.accountType = accountType.toUpperCase();
      }
      if (isActive !== undefined) {
        filter.isActive = isActive === 'true';
      }

      let accounts = await AccountModel.find(filter).sort({ accountCode: 1 });

      // If business has no accounts yet, automatically provision default chart of accounts
      if (accounts.length === 0 && !accountType) {
        await AccountingService.provisionDefaultAccounts(businessId);
        accounts = await AccountModel.find(filter).sort({ accountCode: 1 });
      }

      res.status(200).json({
        success: true,
        data: {
          accounts: accounts.map((a) => a.toPublic())
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/businesses/:businessId/accounting/accounts/:accountId
   * Retrieves single account details for the authorized tenant.
   */
  public static async getAccountById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { accountId } = req.params;

      const account = await AccountModel.findOne({
        businessPublicId: businessId,
        publicId: accountId
      });

      if (!account) {
        res.status(404).json({
          success: false,
          error: {
            code: 'ACCOUNT_NOT_FOUND',
            message: `Account ${accountId} not found in this business.`
          },
          meta: {
            requestId: req.id || 'system',
            timestamp: new Date().toISOString()
          }
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          account: account.toPublic()
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/businesses/:businessId/accounting/accounts/:accountId/balance
   * Returns real-time calculated balance for the specified account.
   */
  public static async getAccountBalance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { accountId } = req.params;
      const { asOfDate } = req.query;

      if (!accountId) {
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_ACCOUNT_ID', message: 'Account ID parameter is required.' },
          meta: { requestId: req.id || 'system', timestamp: new Date().toISOString() }
        });
        return;
      }

      const balance = await AccountingService.getAccountBalance(businessId, accountId, {
        asOfDate: typeof asOfDate === 'string' ? asOfDate : undefined
      });

      res.status(200).json({
        success: true,
        data: {
          balance
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      if (err.message && err.message.includes('ACCOUNT_NOT_FOUND')) {
        res.status(404).json({
          success: false,
          error: {
            code: 'ACCOUNT_NOT_FOUND',
            message: err.message
          },
          meta: {
            requestId: req.id || 'system',
            timestamp: new Date().toISOString()
          }
        });
        return;
      }
      next(err);
    }
  }

  /**
   * GET /api/v1/businesses/:businessId/accounting/journals
   * Lists posted journals with pagination and date filters.
   */
  public static async listJournals(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { fromDate, toDate, sourceType, page = '1', limit = '20' } = req.query;

      const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 20));
      const skip = (pageNum - 1) * limitNum;

      const filter: Record<string, any> = { businessPublicId: businessId };

      if (sourceType && typeof sourceType === 'string') {
        filter.sourceType = sourceType.toUpperCase();
      }

      if (fromDate || toDate) {
        filter.transactionDate = {};
        if (fromDate) filter.transactionDate.$gte = new Date(fromDate as string);
        if (toDate) {
          const end = new Date(toDate as string);
          end.setUTCHours(23, 59, 59, 999);
          filter.transactionDate.$lte = end;
        }
      }

      const [totalCount, journals] = await Promise.all([
        JournalEntryModel.countDocuments(filter),
        JournalEntryModel.find(filter)
          .sort({ transactionDate: -1, entryNumber: -1 })
          .skip(skip)
          .limit(limitNum)
      ]);

      res.status(200).json({
        success: true,
        data: {
          journals: journals.map((j) => j.toPublic()),
          pagination: {
            total: totalCount,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(totalCount / limitNum)
          }
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/businesses/:businessId/accounting/journals/:journalId
   * Retrieves single authorized journal entry.
   */
  public static async getJournalById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { journalId } = req.params;

      const journal = await JournalEntryModel.findOne({
        businessPublicId: businessId,
        publicId: journalId
      });

      if (!journal) {
        res.status(404).json({
          success: false,
          error: {
            code: 'JOURNAL_NOT_FOUND',
            message: `Journal entry ${journalId} not found in this business.`
          },
          meta: {
            requestId: req.id || 'system',
            timestamp: new Date().toISOString()
          }
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          journal: journal.toPublic()
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/businesses/:businessId/accounting/trial-balance
   * Computes trial balance and verifies zero imbalance.
   */
  public static async getTrialBalance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const businessId = req.tenant!.businessId;
      const { asOfDate } = req.query;

      const trialBalance = await AccountingService.getTrialBalance(businessId, {
        asOfDate: typeof asOfDate === 'string' ? asOfDate : undefined
      });

      res.status(200).json({
        success: true,
        data: {
          trialBalance
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err) {
      next(err);
    }
  }
}
