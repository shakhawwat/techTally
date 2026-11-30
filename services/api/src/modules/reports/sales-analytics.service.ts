import {
  CurrencyCode,
  InvoiceStatus,
  MinorUnitAmount,
  SalesAnalyticsReport,
  SalePaymentType
} from '@techytally/contracts';
import {
  SalesInvoiceModel,
  ISalesInvoiceDocument
} from '../sales/sales-invoice.model';
import { JournalEntryModel } from '../accounting/journal-entry.model';
import { Money } from '../../shared/money';
import { PeriodHelper, ResolvedPeriod } from './period.helper';

export class SalesAnalyticsService {
  public static async generateReport(
    businessPublicId: string,
    options?: {
      preset?: string;
      startDate?: string;
      endDate?: string;
      timezone?: string;
    }
  ): Promise<SalesAnalyticsReport> {
    const period: ResolvedPeriod = PeriodHelper.resolvePeriod(options);

    // 1. Query all authoritative ISSUED sales invoices in the period
    const rawInvoices = await SalesInvoiceModel.find({
      businessPublicId,
      invoiceStatus: InvoiceStatus.ISSUED,
      invoiceDate: {
        $gte: period.startUtc,
        $lte: period.endUtc
      }
    }).sort({ invoiceDate: 1 });
    const invoices = rawInvoices as unknown as ISalesInvoiceDocument[];

    let totalRevenueMinor: MinorUnitAmount = 0;
    let cashSalesMinor: MinorUnitAmount = 0;
    let creditSalesMinor: MinorUnitAmount = 0;
    let partiallyPaidSalesMinor: MinorUnitAmount = 0;
    let totalDiscountMinor: MinorUnitAmount = 0;

    let statusPaidMinor: MinorUnitAmount = 0;
    let statusPartiallyPaidMinor: MinorUnitAmount = 0;
    let statusUnpaidMinor: MinorUnitAmount = 0;

    const dateMap = new Map<string, { revenue: MinorUnitAmount; count: number }>();
    const productMap = new Map<
      string,
      {
        productName: string;
        sku: string;
        quantity: number;
        revenue: MinorUnitAmount;
      }
    >();
    const customerMap = new Map<
      string,
      {
        customerName: string;
        revenue: MinorUnitAmount;
        count: number;
      }
    >();
    const cashierMap = new Map<
      string,
      {
        cashierName: string;
        revenue: MinorUnitAmount;
        count: number;
      }
    >();

    for (const inv of invoices) {
      const invTotal = inv.totalMinor;
      totalRevenueMinor = Money.add(totalRevenueMinor, invTotal);
      totalDiscountMinor = Money.add(totalDiscountMinor, inv.discountMinor || 0);

      // Payment Type Breakdown
      if (inv.paymentType === SalePaymentType.CASH) {
        cashSalesMinor = Money.add(cashSalesMinor, invTotal);
      } else if (inv.paymentType === SalePaymentType.CREDIT) {
        creditSalesMinor = Money.add(creditSalesMinor, invTotal);
      } else if (inv.paidMinor > 0 && inv.outstandingMinor > 0) {
        partiallyPaidSalesMinor = Money.add(partiallyPaidSalesMinor, invTotal);
      }

      // Payment Status Breakdown
      if (inv.outstandingMinor === 0) {
        statusPaidMinor = Money.add(statusPaidMinor, invTotal);
      } else if (inv.paidMinor > 0 && inv.outstandingMinor > 0) {
        statusPartiallyPaidMinor = Money.add(statusPartiallyPaidMinor, invTotal);
      } else {
        statusUnpaidMinor = Money.add(statusUnpaidMinor, invTotal);
      }

      // Sales by Date
      const dateKey = inv.invoiceDate.toISOString().split('T')[0] || '';
      const dateEntry = dateMap.get(dateKey) || { revenue: 0, count: 0 };
      dateMap.set(dateKey, {
        revenue: Money.add(dateEntry.revenue, invTotal),
        count: dateEntry.count + 1
      });

      // Sales by Customer
      const custKey = inv.customerPublicId || 'walk-in';
      const custName = inv.customerName || 'Walk-in Customer';
      const custEntry = customerMap.get(custKey) || { customerName: custName, revenue: 0, count: 0 };
      customerMap.set(custKey, {
        customerName: custName,
        revenue: Money.add(custEntry.revenue, invTotal),
        count: custEntry.count + 1
      });

      // Sales by Cashier
      const cashierKey = inv.issuedBy || inv.createdBy || 'system';
      const cashierEntry = cashierMap.get(cashierKey) || { cashierName: cashierKey, revenue: 0, count: 0 };
      cashierMap.set(cashierKey, {
        cashierName: cashierKey,
        revenue: Money.add(cashierEntry.revenue, invTotal),
        count: cashierEntry.count + 1
      });

      // Sales by Product
      for (const line of inv.lineItems) {
        const prodKey = line.productPublicId || line.productName;
        const prodEntry = productMap.get(prodKey) || {
          productName: line.productName,
          sku: line.sku || '',
          quantity: 0,
          revenue: 0
        };
        productMap.set(prodKey, {
          productName: line.productName,
          sku: line.sku || prodEntry.sku,
          quantity: prodEntry.quantity + line.quantity,
          revenue: Money.add(prodEntry.revenue, line.lineTotalMinor)
        });
      }
    }

    // 2. Fetch authoritative COGS from General Ledger Account 5000 in this period
    const cogsPipeline = [
      {
        $match: {
          businessPublicId,
          status: 'POSTED',
          transactionDate: {
            $gte: period.startUtc,
            $lte: period.endUtc
          },
          'lines.accountCode': '5000'
        }
      },
      { $unwind: '$lines' },
      { $match: { 'lines.accountCode': '5000' } },
      {
        $group: {
          _id: null,
          totalDebit: { $sum: '$lines.debitAmount' },
          totalCredit: { $sum: '$lines.creditAmount' }
        }
      }
    ];

    const [cogsAgg] = await JournalEntryModel.aggregate(cogsPipeline);
    const totalCogsMinor: MinorUnitAmount = Money.subtract(
      cogsAgg?.totalDebit || 0,
      cogsAgg?.totalCredit || 0
    );

    const salesCount = invoices.length;
    const averageInvoiceValueMinor =
      salesCount > 0 ? Math.round(totalRevenueMinor / salesCount) : 0;
    const grossProfitMinor = Money.subtract(totalRevenueMinor, totalCogsMinor);

    // Format results
    const salesByDate = Array.from(dateMap.entries()).map(([date, val]) => ({
      date,
      revenueMinor: val.revenue,
      salesCount: val.count
    }));

    const salesByCustomer = Array.from(customerMap.entries()).map(([customerId, val]) => ({
      customerId: customerId === 'walk-in' ? undefined : customerId,
      customerName: val.customerName,
      salesCount: val.count,
      revenueMinor: val.revenue
    }));
    salesByCustomer.sort((a, b) => b.revenueMinor - a.revenueMinor);

    const salesByCashier = Array.from(cashierMap.entries()).map(([cashierId, val]) => ({
      cashierId,
      cashierName: val.cashierName,
      salesCount: val.count,
      revenueMinor: val.revenue
    }));
    salesByCashier.sort((a, b) => b.revenueMinor - a.revenueMinor);

    const salesByProduct = Array.from(productMap.entries()).map(([productId, val]) => {
      // Pro-rate COGS per product based on revenue share if individual COGS is not tracked separately
      const productCogs =
        totalRevenueMinor > 0
          ? Math.round((val.revenue / totalRevenueMinor) * totalCogsMinor)
          : 0;
      return {
        productId,
        productName: val.productName,
        sku: val.sku,
        quantitySold: val.quantity,
        revenueMinor: val.revenue,
        cogsMinor: productCogs,
        grossProfitMinor: Money.subtract(val.revenue, productCogs)
      };
    });
    salesByProduct.sort((a, b) => b.revenueMinor - a.revenueMinor);

    return {
      businessId: businessPublicId,
      currency: CurrencyCode.BDT,
      period: {
        preset: period.preset,
        startDate: period.startDate,
        endDate: period.endDate,
        timezone: period.timezone
      },
      generatedAt: new Date().toISOString(),
      summary: {
        totalRevenueMinor,
        salesCount,
        cashSalesMinor,
        creditSalesMinor,
        partiallyPaidSalesMinor,
        averageInvoiceValueMinor,
        totalDiscountMinor,
        totalCogsMinor,
        grossProfitMinor
      },
      salesByDate,
      salesByProduct,
      salesByCustomer,
      salesByCashier,
      salesByPaymentStatus: {
        paidMinor: statusPaidMinor,
        partiallyPaidMinor: statusPartiallyPaidMinor,
        unpaidMinor: statusUnpaidMinor
      }
    };
  }
}
