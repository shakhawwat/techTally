import {
  CurrencyCode,
  InvoiceStatus,
  MinorUnitAmount,
  PurchaseAnalyticsReport,
  PurchasePaymentType
} from '@techytally/contracts';
import {
  PurchaseInvoiceModel,
  IPurchaseInvoiceDocument
} from '../purchases/purchase-invoice.model';
import { Money } from '../../shared/money';
import { PeriodHelper, ResolvedPeriod } from './period.helper';

export class PurchaseAnalyticsService {
  public static async generateReport(
    businessPublicId: string,
    options?: {
      preset?: string;
      startDate?: string;
      endDate?: string;
      timezone?: string;
    }
  ): Promise<PurchaseAnalyticsReport> {
    const period: ResolvedPeriod = PeriodHelper.resolvePeriod(options);

    // 1. Query all authoritative ISSUED purchase invoices in the period
    const rawBills = await PurchaseInvoiceModel.find({
      businessPublicId,
      invoiceStatus: InvoiceStatus.ISSUED,
      purchaseDate: {
        $gte: period.startUtc,
        $lte: period.endUtc
      }
    }).sort({ purchaseDate: 1 });
    const bills = rawBills as unknown as IPurchaseInvoiceDocument[];

    let totalPurchasesMinor: MinorUnitAmount = 0;
    let inventoryPurchasesMinor: MinorUnitAmount = 0;
    let expensePurchasesMinor: MinorUnitAmount = 0;
    let cashPurchasesMinor: MinorUnitAmount = 0;
    let creditPurchasesMinor: MinorUnitAmount = 0;
    let supplierOutstandingMinor: MinorUnitAmount = 0;

    const dateMap = new Map<string, { total: MinorUnitAmount; count: number }>();
    const supplierMap = new Map<
      string,
      {
        supplierName: string;
        total: MinorUnitAmount;
        count: number;
      }
    >();
    const productMap = new Map<
      string,
      {
        productName: string;
        quantity: number;
        cost: MinorUnitAmount;
      }
    >();

    for (const bill of bills) {
      const billTotal = bill.totalMinor;
      totalPurchasesMinor = Money.add(totalPurchasesMinor, billTotal);
      supplierOutstandingMinor = Money.add(supplierOutstandingMinor, bill.outstandingMinor || 0);

      // Payment Type Breakdown
      if (bill.paymentType === PurchasePaymentType.CASH) {
        cashPurchasesMinor = Money.add(cashPurchasesMinor, billTotal);
      } else if (bill.paymentType === PurchasePaymentType.CREDIT) {
        creditPurchasesMinor = Money.add(creditPurchasesMinor, billTotal);
      }

      // Check if bill has line items linked to catalog products (inventory) vs general expense
      let billInventoryCost = 0;
      let billExpenseCost = 0;

      for (const line of bill.lineItems) {
        if (line.productPublicId) {
          billInventoryCost = Money.add(billInventoryCost, line.lineTotalMinor);
        } else {
          billExpenseCost = Money.add(billExpenseCost, line.lineTotalMinor);
        }

        const prodKey = line.productPublicId || line.productName;
        const prodEntry = productMap.get(prodKey) || {
          productName: line.productName,
          quantity: 0,
          cost: 0
        };
        productMap.set(prodKey, {
          productName: line.productName,
          quantity: prodEntry.quantity + line.quantity,
          cost: Money.add(prodEntry.cost, line.lineTotalMinor)
        });
      }

      // If all lines were catalog products or if no explicit classification, attribute to inventory
      if (billInventoryCost > 0 || bill.lineItems.length > 0) {
        inventoryPurchasesMinor = Money.add(inventoryPurchasesMinor, billInventoryCost || billTotal);
        expensePurchasesMinor = Money.add(expensePurchasesMinor, billExpenseCost);
      } else {
        inventoryPurchasesMinor = Money.add(inventoryPurchasesMinor, billTotal);
      }

      // Purchases by Date
      const dateKey = bill.purchaseDate.toISOString().split('T')[0] || '';
      const dateEntry = dateMap.get(dateKey) || { total: 0, count: 0 };
      dateMap.set(dateKey, {
        total: Money.add(dateEntry.total, billTotal),
        count: dateEntry.count + 1
      });

      // Purchases by Supplier
      const suppKey = bill.supplierPublicId || 'general';
      const suppName = bill.supplierName || 'General Supplier';
      const suppEntry = supplierMap.get(suppKey) || { supplierName: suppName, total: 0, count: 0 };
      supplierMap.set(suppKey, {
        supplierName: suppName,
        total: Money.add(suppEntry.total, billTotal),
        count: suppEntry.count + 1
      });
    }

    const purchaseCount = bills.length;
    const averageBillValueMinor =
      purchaseCount > 0 ? Math.round(totalPurchasesMinor / purchaseCount) : 0;

    const purchasesByDate = Array.from(dateMap.entries()).map(([date, val]) => ({
      date,
      totalPurchasesMinor: val.total,
      purchaseCount: val.count
    }));

    const purchasesBySupplier = Array.from(supplierMap.entries()).map(([supplierId, val]) => ({
      supplierId: supplierId === 'general' ? undefined : supplierId,
      supplierName: val.supplierName,
      purchaseCount: val.count,
      totalPurchasesMinor: val.total
    }));
    purchasesBySupplier.sort((a, b) => b.totalPurchasesMinor - a.totalPurchasesMinor);

    const purchasesByProduct = Array.from(productMap.entries()).map(([productId, val]) => ({
      productId,
      productName: val.productName,
      quantityPurchased: val.quantity,
      totalCostMinor: val.cost
    }));
    purchasesByProduct.sort((a, b) => b.totalCostMinor - a.totalCostMinor);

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
        totalPurchasesMinor,
        purchaseCount,
        inventoryPurchasesMinor,
        expensePurchasesMinor,
        cashPurchasesMinor,
        creditPurchasesMinor,
        averageBillValueMinor,
        supplierOutstandingMinor
      },
      purchasesByDate,
      purchasesBySupplier,
      purchasesByProduct
    };
  }
}
