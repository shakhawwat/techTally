import {
  CurrencyCode,
  InvoiceStatus,
  MinorUnitAmount,
  SupplierPayablesReport,
  SupplierOutstandingItem,
  AgingBucketItem
} from '@techytally/contracts';
import { JournalEntryModel } from '../accounting/journal-entry.model';
import { ContactModel } from '../contacts/contact.model';
import { PurchaseInvoiceModel, IPurchaseInvoiceDocument } from '../purchases/purchase-invoice.model';
import { Money } from '../../shared/money';
import { PeriodHelper } from './period.helper';

export class PayablesReportService {
  public static async generateReport(
    businessPublicId: string,
    options?: {
      asOfDate?: string;
      timezone?: string;
    }
  ): Promise<SupplierPayablesReport> {
    const { asOfDateStr, cutoffUtc } = PeriodHelper.resolveAsOfDate(
      options?.asOfDate,
      options?.timezone
    );

    // 1. Calculate General Ledger Accounts Payable (Account 2000) balance as of cutoff
    const glApPipeline = [
      {
        $match: {
          businessPublicId,
          status: { $in: ['POSTED', 'REVERSED'] },
          transactionDate: { $lte: cutoffUtc },
          'lines.accountCode': '2000'
        }
      },
      { $unwind: '$lines' },
      { $match: { 'lines.accountCode': '2000' } },
      {
        $group: {
          _id: null,
          totalDebit: { $sum: '$lines.debitAmount' },
          totalCredit: { $sum: '$lines.creditAmount' }
        }
      }
    ];

    const [glApAgg] = await JournalEntryModel.aggregate(glApPipeline);
    const glApDebit = glApAgg?.totalDebit || 0;
    const glApCredit = glApAgg?.totalCredit || 0;
    // Credit-normal: Credits - Debits
    const glAccountsPayableMinor = Money.subtract(glApCredit, glApDebit);

    // 2. Query contact-level subledger balances on Account 2000
    const contactApPipeline = [
      {
        $match: {
          businessPublicId,
          status: { $in: ['POSTED', 'REVERSED'] },
          transactionDate: { $lte: cutoffUtc },
          'lines.accountCode': '2000'
        }
      },
      { $unwind: '$lines' },
      {
        $match: {
          'lines.accountCode': '2000',
          'lines.contactPublicId': { $exists: true, $nin: [null, ''] }
        }
      },
      {
        $group: {
          _id: '$lines.contactPublicId',
          totalDebit: { $sum: '$lines.debitAmount' },
          totalCredit: { $sum: '$lines.creditAmount' },
          lastTransactionDate: { $max: '$transactionDate' }
        }
      }
    ];

    const contactAggs = await JournalEntryModel.aggregate(contactApPipeline);

    // 3. Query all contacts for details
    const contactIds = contactAggs.map((c) => c._id);
    const contacts = contactIds.length > 0
      ? await ContactModel.find({ businessPublicId, publicId: { $in: contactIds } })
      : [];
    const contactMap = new Map(contacts.map((c) => [c.publicId, c]));

    // 4. Query outstanding issued purchase invoices up to cutoff date to compute bill-level aging
    const rawBills = await PurchaseInvoiceModel.find({
      businessPublicId,
      invoiceStatus: InvoiceStatus.ISSUED,
      outstandingMinor: { $gt: 0 },
      purchaseDate: { $lte: cutoffUtc }
    }).sort({ purchaseDate: 1 });
    const outstandingBills = rawBills as unknown as IPurchaseInvoiceDocument[];

    const supplierBillMap = new Map<string, IPurchaseInvoiceDocument[]>();
    for (const bill of outstandingBills) {
      if (!bill.supplierPublicId) continue;
      const list = supplierBillMap.get(bill.supplierPublicId) || [];
      list.push(bill);
      supplierBillMap.set(bill.supplierPublicId, list);
    }

    const supplierItems: SupplierOutstandingItem[] = [];
    let totalPayableMinor: MinorUnitAmount = 0;

    const summaryAging: AgingBucketItem = {
      currentMinor: 0,
      days1To30Minor: 0,
      days31To60Minor: 0,
      days61To90Minor: 0,
      days90PlusMinor: 0,
      unclassifiedMinor: 0,
      totalDueMinor: 0
    };

    const asOfMs = cutoffUtc.getTime();

    for (const cAgg of contactAggs) {
      // Payable is credit-normal: Credits - Debits
      const due = Money.subtract(cAgg.totalCredit || 0, cAgg.totalDebit || 0);
      if (due <= 0) continue; // Skip contacts with zero or debit balance

      totalPayableMinor = Money.add(totalPayableMinor, due);

      const contact = contactMap.get(cAgg._id);
      const bills = supplierBillMap.get(cAgg._id) || [];

      const aging: AgingBucketItem = {
        currentMinor: 0,
        days1To30Minor: 0,
        days31To60Minor: 0,
        days61To90Minor: 0,
        days90PlusMinor: 0,
        unclassifiedMinor: 0,
        totalDueMinor: due
      };

      let agedFromBills = 0;
      let oldestBillDate: string | null = null;

      for (const bill of bills) {
        if (!oldestBillDate) {
          oldestBillDate = bill.purchaseDate.toISOString().split('T')[0] || null;
        }

        const billDue = bill.outstandingMinor;
        if (billDue <= 0) continue;

        if (!bill.dueDate) {
          aging.unclassifiedMinor = Money.add(aging.unclassifiedMinor, billDue);
        } else {
          const dueMs = bill.dueDate.getTime();
          const diffDays = Math.floor((asOfMs - dueMs) / (24 * 60 * 60 * 1000));

          if (diffDays <= 0) {
            aging.currentMinor = Money.add(aging.currentMinor, billDue);
          } else if (diffDays <= 30) {
            aging.days1To30Minor = Money.add(aging.days1To30Minor, billDue);
          } else if (diffDays <= 60) {
            aging.days31To60Minor = Money.add(aging.days31To60Minor, billDue);
          } else if (diffDays <= 90) {
            aging.days61To90Minor = Money.add(aging.days61To90Minor, billDue);
          } else {
            aging.days90PlusMinor = Money.add(aging.days90PlusMinor, billDue);
          }
        }
        agedFromBills = Money.add(agedFromBills, billDue);
      }

      // If supplier subledger balance exceeds aged bills (e.g. manual Khata entries, opening balances),
      // the remainder is unclassified (never assume overdue).
      if (due > agedFromBills) {
        const unclassifiedRemainder = Money.subtract(due, agedFromBills);
        aging.unclassifiedMinor = Money.add(aging.unclassifiedMinor, unclassifiedRemainder);
      }

      // Accumulate to overall summary aging
      summaryAging.currentMinor = Money.add(summaryAging.currentMinor, aging.currentMinor);
      summaryAging.days1To30Minor = Money.add(summaryAging.days1To30Minor, aging.days1To30Minor);
      summaryAging.days31To60Minor = Money.add(summaryAging.days31To60Minor, aging.days31To60Minor);
      summaryAging.days61To90Minor = Money.add(summaryAging.days61To90Minor, aging.days61To90Minor);
      summaryAging.days90PlusMinor = Money.add(summaryAging.days90PlusMinor, aging.days90PlusMinor);
      summaryAging.unclassifiedMinor = Money.add(summaryAging.unclassifiedMinor, aging.unclassifiedMinor);
      summaryAging.totalDueMinor = Money.add(summaryAging.totalDueMinor, aging.totalDueMinor);

      supplierItems.push({
        contactId: cAgg._id,
        displayName: contact?.displayName || 'Unknown Supplier',
        phone: contact?.phone || null,
        payableDueMinor: due,
        aging,
        oldestBillDate,
        lastPaymentDate: cAgg.lastTransactionDate ? cAgg.lastTransactionDate.toISOString().split('T')[0] : null
      });
    }

    // Sort suppliers descending by outstanding due
    supplierItems.sort((a, b) => b.payableDueMinor - a.payableDueMinor);

    const isReconciled = totalPayableMinor === glAccountsPayableMinor;
    const reconciliationDifferenceMinor = Math.abs(totalPayableMinor - glAccountsPayableMinor);

    return {
      businessId: businessPublicId,
      currency: CurrencyCode.BDT,
      asOfDate: asOfDateStr,
      generatedAt: new Date().toISOString(),
      totalPayableMinor,
      glAccountsPayableMinor,
      isReconciled,
      reconciliationDifferenceMinor,
      summaryAging,
      suppliers: supplierItems,
      totalSuppliersWithDue: supplierItems.length
    };
  }
}
