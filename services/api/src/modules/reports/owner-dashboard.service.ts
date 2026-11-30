import {
  CurrencyCode,
  OwnerDashboardSummary
} from '@techytally/contracts';
import { BusinessModel } from '../businesses/business.model';
import { ProfitLossReportService } from './profit-loss.service';
import { SalesAnalyticsService } from './sales-analytics.service';
import { ReceivablesReportService } from './receivables-report.service';
import { PayablesReportService } from './payables-report.service';
import { InventoryAnalyticsService } from './inventory-analytics.service';
import { CashFlowReportService } from './cash-flow.service';
import { PeriodHelper, ResolvedPeriod } from './period.helper';

export class OwnerDashboardService {
  public static async generateSummary(
    businessPublicId: string,
    options?: {
      preset?: string;
      startDate?: string;
      endDate?: string;
      timezone?: string;
    }
  ): Promise<OwnerDashboardSummary> {
    const period: ResolvedPeriod = PeriodHelper.resolvePeriod(options);

    // Fetch business name
    const business = await BusinessModel.findOne({ publicId: businessPublicId });
    const businessName = business?.name || 'My Business';

    // Parallel fetch of report metrics
    const [pnl, sales, receivables, payables, inventory, cashFlow, todaySales] =
      await Promise.all([
        ProfitLossReportService.generateReport(businessPublicId, options),
        SalesAnalyticsService.generateReport(businessPublicId, options),
        ReceivablesReportService.generateReport(businessPublicId, {
          asOfDate: period.endDate,
          timezone: period.timezone
        }),
        PayablesReportService.generateReport(businessPublicId, {
          asOfDate: period.endDate,
          timezone: period.timezone
        }),
        InventoryAnalyticsService.generateReport(businessPublicId, {
          asOfDate: period.endDate,
          timezone: period.timezone
        }),
        CashFlowReportService.generateReport(businessPublicId, options),
        SalesAnalyticsService.generateReport(businessPublicId, {
          preset: 'TODAY',
          timezone: period.timezone
        })
      ]);

    const topProducts = sales.salesByProduct.slice(0, 5).map((p) => ({
      productId: p.productId,
      productName: p.productName,
      quantitySold: p.quantitySold,
      revenueMinor: p.revenueMinor
    }));

    const lowStockAlerts = inventory.lowStockItems.slice(0, 5).map((item) => ({
      productId: item.productId,
      productName: item.productName,
      availableStock: item.availableStock,
      unit: item.unit
    }));

    return {
      businessId: businessPublicId,
      businessName,
      currency: CurrencyCode.BDT,
      period: {
        preset: period.preset,
        startDate: period.startDate,
        endDate: period.endDate,
        timezone: period.timezone
      },
      generatedAt: new Date().toISOString(),
      metrics: {
        totalRevenueMinor: pnl.revenue.totalRevenueMinor,
        totalExpensesMinor: pnl.operatingExpenses.totalExpensesMinor,
        grossProfitMinor: pnl.grossProfitMinor,
        netProfitMinor: pnl.netProfitMinor,
        cashBalanceMinor: cashFlow.closingCashMinor,
        receivablesDueMinor: receivables.totalReceivableMinor,
        payablesDueMinor: payables.totalPayableMinor,
        inventoryValuationMinor: inventory.summary.inventoryValuationMinor,
        todaySalesMinor: todaySales.summary.totalRevenueMinor,
        todaySalesCount: todaySales.summary.salesCount
      },
      salesTrend: sales.salesByDate,
      topProducts,
      lowStockAlerts
    };
  }
}
