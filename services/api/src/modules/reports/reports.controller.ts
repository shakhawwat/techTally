import { Request, Response } from 'express';
import { ProfitLossReportService } from './profit-loss.service';
import { BalanceSheetReportService } from './balance-sheet.service';
import { CashFlowReportService } from './cash-flow.service';
import { TrialBalanceReportService } from './trial-balance-report.service';
import { GeneralLedgerReportService } from './general-ledger-report.service';
import { ReceivablesReportService } from './receivables-report.service';
import { PayablesReportService } from './payables-report.service';
import { SalesAnalyticsService } from './sales-analytics.service';
import { PurchaseAnalyticsService } from './purchase-analytics.service';
import { InventoryAnalyticsService } from './inventory-analytics.service';
import { OwnerDashboardService } from './owner-dashboard.service';
import { ReportReconciliationService } from './report-reconciliation.service';
import { ReportExportService } from './report-export.service';

export class ReportsController {
  public static async getOwnerDashboard(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId || req.tenant?.businessId;
      const { preset, startDate, endDate, timezone } = req.query as Record<string, string>;

      const summary = await OwnerDashboardService.generateSummary(businessId!, {
        preset,
        startDate,
        endDate,
        timezone
      });

      res.status(200).json({
        success: true,
        data: summary,
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: { code: 'DASHBOARD_REPORT_ERROR', message: err.message },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
    }
  }

  public static async getProfitLoss(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId || req.tenant?.businessId;
      const { preset, startDate, endDate, timezone, format } = req.query as Record<string, string>;

      const report = await ProfitLossReportService.generateReport(businessId!, {
        preset,
        startDate,
        endDate,
        timezone
      });

      if (format === 'csv') {
        const csv = ReportExportService.exportProfitLossToCsv(report);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="profit-loss-${report.period.startDate}.csv"`);
        res.status(200).send(csv);
        return;
      }

      res.status(200).json({
        success: true,
        data: report,
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: { code: 'PROFIT_LOSS_REPORT_ERROR', message: err.message },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
    }
  }

  public static async getBalanceSheet(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId || req.tenant?.businessId;
      const { asOfDate, timezone, format } = req.query as Record<string, string>;

      const report = await BalanceSheetReportService.generateReport(businessId!, {
        asOfDate,
        timezone
      });

      if (format === 'csv') {
        const csv = ReportExportService.exportBalanceSheetToCsv(report);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="balance-sheet-${report.asOfDate}.csv"`);
        res.status(200).send(csv);
        return;
      }

      res.status(200).json({
        success: true,
        data: report,
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: { code: 'BALANCE_SHEET_REPORT_ERROR', message: err.message },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
    }
  }

  public static async getCashFlow(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId || req.tenant?.businessId;
      const { preset, startDate, endDate, timezone } = req.query as Record<string, string>;

      const report = await CashFlowReportService.generateReport(businessId!, {
        preset,
        startDate,
        endDate,
        timezone
      });

      res.status(200).json({
        success: true,
        data: report,
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: { code: 'CASH_FLOW_REPORT_ERROR', message: err.message },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
    }
  }

  public static async getTrialBalance(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId || req.tenant?.businessId;
      const { asOfDate, timezone, format } = req.query as Record<string, string>;

      const report = await TrialBalanceReportService.generateReport(businessId!, {
        asOfDate,
        timezone
      });

      if (format === 'csv') {
        const csv = ReportExportService.exportTrialBalanceToCsv(report);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="trial-balance-${report.asOfDate}.csv"`);
        res.status(200).send(csv);
        return;
      }

      res.status(200).json({
        success: true,
        data: report,
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: { code: 'TRIAL_BALANCE_REPORT_ERROR', message: err.message },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
    }
  }

  public static async getGeneralLedger(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId || req.tenant?.businessId;
      const {
        accountId,
        accountCode,
        preset,
        startDate,
        endDate,
        timezone,
        limit,
        skip
      } = req.query as Record<string, string>;

      const report = await GeneralLedgerReportService.generateReport(businessId!, {
        accountPublicId: accountId,
        accountCode,
        preset,
        startDate,
        endDate,
        timezone,
        limit: limit ? parseInt(limit, 10) : undefined,
        skip: skip ? parseInt(skip, 10) : undefined
      });

      res.status(200).json({
        success: true,
        data: report,
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      const statusCode = err.message?.startsWith('ACCOUNT_NOT_FOUND') ? 404 : 500;
      res.status(statusCode).json({
        success: false,
        error: { code: 'GENERAL_LEDGER_REPORT_ERROR', message: err.message },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
    }
  }

  public static async getReceivables(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId || req.tenant?.businessId;
      const { asOfDate, timezone, format } = req.query as Record<string, string>;

      const report = await ReceivablesReportService.generateReport(businessId!, {
        asOfDate,
        timezone
      });

      if (format === 'csv') {
        const csv = ReportExportService.exportReceivablesToCsv(report);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="receivables-${report.asOfDate}.csv"`);
        res.status(200).send(csv);
        return;
      }

      res.status(200).json({
        success: true,
        data: report,
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: { code: 'RECEIVABLES_REPORT_ERROR', message: err.message },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
    }
  }

  public static async getPayables(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId || req.tenant?.businessId;
      const { asOfDate, timezone } = req.query as Record<string, string>;

      const report = await PayablesReportService.generateReport(businessId!, {
        asOfDate,
        timezone
      });

      res.status(200).json({
        success: true,
        data: report,
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: { code: 'PAYABLES_REPORT_ERROR', message: err.message },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
    }
  }

  public static async getSalesAnalytics(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId || req.tenant?.businessId;
      const { preset, startDate, endDate, timezone } = req.query as Record<string, string>;

      const report = await SalesAnalyticsService.generateReport(businessId!, {
        preset,
        startDate,
        endDate,
        timezone
      });

      res.status(200).json({
        success: true,
        data: report,
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: { code: 'SALES_ANALYTICS_ERROR', message: err.message },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
    }
  }

  public static async getPurchaseAnalytics(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId || req.tenant?.businessId;
      const { preset, startDate, endDate, timezone } = req.query as Record<string, string>;

      const report = await PurchaseAnalyticsService.generateReport(businessId!, {
        preset,
        startDate,
        endDate,
        timezone
      });

      res.status(200).json({
        success: true,
        data: report,
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: { code: 'PURCHASE_ANALYTICS_ERROR', message: err.message },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
    }
  }

  public static async getInventoryAnalytics(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId || req.tenant?.businessId;
      const { asOfDate, timezone } = req.query as Record<string, string>;

      const report = await InventoryAnalyticsService.generateReport(businessId!, {
        asOfDate,
        timezone
      });

      res.status(200).json({
        success: true,
        data: report,
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: { code: 'INVENTORY_ANALYTICS_ERROR', message: err.message },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
    }
  }

  public static async getReconciliation(req: Request, res: Response): Promise<void> {
    try {
      const businessId = req.params.businessId || req.tenant?.businessId;
      const { asOfDate, timezone } = req.query as Record<string, string>;

      const report = await ReportReconciliationService.runReconciliation(businessId!, {
        asOfDate,
        timezone
      });

      res.status(200).json({
        success: true,
        data: report,
        meta: {
          requestId: req.id,
          timestamp: new Date().toISOString()
        }
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: { code: 'RECONCILIATION_REPORT_ERROR', message: err.message },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
    }
  }
}
