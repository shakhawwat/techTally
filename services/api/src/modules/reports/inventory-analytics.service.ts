import {
  CurrencyCode,
  MinorUnitAmount,
  InventoryAnalyticsReport,
  ProductStatus
} from '@techytally/contracts';
import { ProductModel } from '../inventory/product.model';
import { StockItemModel } from '../inventory/stock-item.model';
import { JournalEntryModel } from '../accounting/journal-entry.model';
import { Money } from '../../shared/money';
import { PeriodHelper } from './period.helper';

export class InventoryAnalyticsService {
  public static async generateReport(
    businessPublicId: string,
    options?: {
      asOfDate?: string;
      timezone?: string;
    }
  ): Promise<InventoryAnalyticsReport> {
    const { asOfDateStr, cutoffUtc } = PeriodHelper.resolveAsOfDate(
      options?.asOfDate,
      options?.timezone
    );

    // 1. Calculate General Ledger Inventory Account (1200) balance as of cutoff
    const glInvPipeline = [
      {
        $match: {
          businessPublicId,
          status: { $in: ['POSTED', 'REVERSED'] },
          transactionDate: { $lte: cutoffUtc },
          'lines.accountCode': '1200'
        }
      },
      { $unwind: '$lines' },
      { $match: { 'lines.accountCode': '1200' } },
      {
        $group: {
          _id: null,
          totalDebit: { $sum: '$lines.debitAmount' },
          totalCredit: { $sum: '$lines.creditAmount' }
        }
      }
    ];

    const [glInvAgg] = await JournalEntryModel.aggregate(glInvPipeline);
    const glInvDebit = glInvAgg?.totalDebit || 0;
    const glInvCredit = glInvAgg?.totalCredit || 0;
    const glInventoryAccountMinor = Money.subtract(glInvDebit, glInvCredit);

    // 2. Fetch all products
    const products = await ProductModel.find({
      businessPublicId,
      status: { $ne: ProductStatus.ARCHIVED }
    });

    const activeProducts = products.filter((p) => p.status === ProductStatus.ACTIVE);
    const physicalProducts = activeProducts.filter((p) => p.productType === 'PHYSICAL');

    // 3. Fetch current stock items across all locations
    const stockItems = await StockItemModel.find({ businessPublicId });
    const stockMap = new Map<string, typeof stockItems>();
    for (const item of stockItems) {
      const list = stockMap.get(item.productPublicId) || [];
      list.push(item);
      stockMap.set(item.productPublicId, list);
    }

    let totalStockQuantity = 0;
    let inventoryValuationMinor: MinorUnitAmount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    const lowStockItems: InventoryAnalyticsReport['lowStockItems'] = [];
    const stockValuationByProduct: InventoryAnalyticsReport['stockValuationByProduct'] = [];

    for (const prod of physicalProducts) {
      const items = stockMap.get(prod.publicId) || [];
      const prodTotalQty = items.reduce((acc, it) => acc + it.currentQuantity, 0);
      const prodTotalValuation = items.reduce((acc, it) => acc + (it.totalValueMinor || 0), 0);

      totalStockQuantity += prodTotalQty;
      inventoryValuationMinor = Money.add(inventoryValuationMinor, prodTotalValuation);

      const avgCost =
        prodTotalQty > 0 ? Math.round(prodTotalValuation / prodTotalQty) : prod.purchasePriceMinor;

      if (prodTotalQty <= 0) {
        outOfStockCount++;
      } else if (prodTotalQty <= prod.lowStockThreshold) {
        lowStockCount++;
      }

      if (prodTotalQty <= prod.lowStockThreshold) {
        lowStockItems.push({
          productId: prod.publicId,
          productName: prod.name,
          sku: prod.sku,
          availableStock: prodTotalQty,
          minStockAlert: prod.lowStockThreshold,
          unit: prod.unit,
          valuationMinor: prodTotalValuation
        });
      }

      stockValuationByProduct.push({
        productId: prod.publicId,
        productName: prod.name,
        sku: prod.sku,
        stockQuantity: prodTotalQty,
        averageCostMinor: avgCost,
        totalValuationMinor: prodTotalValuation
      });
    }

    // Sort valuation descending
    stockValuationByProduct.sort((a, b) => b.totalValuationMinor - a.totalValuationMinor);
    lowStockItems.sort((a, b) => a.availableStock - b.availableStock);

    const isReconciled = inventoryValuationMinor === glInventoryAccountMinor;
    const reconciliationDifferenceMinor = Math.abs(inventoryValuationMinor - glInventoryAccountMinor);

    return {
      businessId: businessPublicId,
      currency: CurrencyCode.BDT,
      asOfDate: asOfDateStr,
      generatedAt: new Date().toISOString(),
      summary: {
        totalActiveProducts: activeProducts.length,
        totalPhysicalItems: physicalProducts.length,
        totalStockQuantity,
        inventoryValuationMinor,
        glInventoryAccountMinor,
        isReconciled,
        reconciliationDifferenceMinor,
        lowStockCount,
        outOfStockCount
      },
      lowStockItems,
      stockValuationByProduct
    };
  }
}
