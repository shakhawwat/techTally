import {
  CurrencyCode,
  InvoiceStatus,
  MinorUnitAmount,
  CustomerReceivablesReport,
  CustomerOutstandingItem,
  AgingBucketItem
} from '@techytally/contracts';
import { JournalEntryModel } from '../accounting/journal-entry.model';
import { ContactModel } from '../contacts/contact.model';
import { SalesInvoiceModel, ISalesInvoiceDocument } from '../sales/sales-invoice.model';
import { Money } from '../../shared/money';
import { PeriodHelper } from './period.helper';

export class ReceivablesReportService {
  public static async generateReport(
    businessPublicId: string,
    options?: {
      asOfDate?: string;
      timezone?: string;
    }
  ): Promise<CustomerReceivablesReport> {
    const { asOfDateStr, cutoffUtc } = PeriodHelper.resolveAsOfDate(
      options?.asOfDate,
      options?.timezone
    );

    // 1. Calculate General Ledger Accounts Receivable (Account 1100) balance as of cutoff
    const glArPipeline = [
      {
        $match: {
          businessPublicId,
          status: { $in: ['POSTED', 'REVERSED'] },
          transactionDate: { $lte: cutoffUtc },
          'lines.accountCode': '1100'
        }
      },
      { $unwind: '$lines' },
      { $match: { 'lines.accountCode': '1100' } },
      {
        $group: {
          _id: null,
          totalDebit: { $sum: '$lines.debitAmount' },
          totalCredit: { $sum: '$lines.creditAmount' }
        }
      }
    ];

    const [glArAgg] = await JournalEntryModel.aggregate(glArPipeline);
    const glArDebit = glArAgg?.totalDebit || 0;
    const glArCredit = glArAgg?.totalCredit || 0;
    const glAccountsReceivableMinor = Money.subtract(glArDebit, glArCredit);

    // 2. Query contact-level subledger balances on Account 1100
    const contactArPipeline = [
      {
        $match: {
          businessPublicId,
          status: { $in: ['POSTED', 'REVERSED'] },
          transactionDate: { $lte: cutoffUtc },
          'lines.accountCode': '1100'
        }
      },
      { $unwind: '$lines' },
      {
        $match: {
          'lines.accountCode': '1100',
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

    const contactAggs = await JournalEntryModel.aggregate(contactArPipeline);

    // 3. Query all contacts for details
    const contactIds = contactAggs.map((c) => c._id);
    const contacts = contactIds.length > 0
      ? await ContactModel.find({ businessPublicId, publicId: { $in: contactIds } })
      : [];
    const contactMap = new Map(contacts.map((c) => [c.publicId, c]));

    // 4. Query outstanding issued sales invoices up to cutoff date to compute invoice-level aging
    const rawInvoices = await SalesInvoiceModel.find({
      businessPublicId,
      invoiceStatus: InvoiceStatus.ISSUED,
      outstandingMinor: { $gt: 0 },
      invoiceDate: { $lte: cutoffUtc }
    }).sort({ invoiceDate: 1 });
    const outstandingInvoices = rawInvoices as unknown as ISalesInvoiceDocument[];

    const customerInvoiceMap = new Map<string, ISalesInvoiceDocument[]>();
    for (const inv of outstandingInvoices) {
      if (!inv.customerPublicId) continue;
      const list = customerInvoiceMap.get(inv.customerPublicId) || [];
      list.push(inv);
      customerInvoiceMap.set(inv.customerPublicId, list);
    }

    const customerItems: CustomerOutstandingItem[] = [];
    let totalReceivableMinor: MinorUnitAmount = 0;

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
      const due = Money.subtract(cAgg.totalDebit || 0, cAgg.totalCredit || 0);
      if (due <= 0) continue; // Skip contacts with zero or credit balance

      totalReceivableMinor = Money.add(totalReceivableMinor, due);

      const contact = contactMap.get(cAgg._id);
      const invoices = customerInvoiceMap.get(cAgg._id) || [];

      const aging: AgingBucketItem = {
        currentMinor: 0,
        days1To30Minor: 0,
        days31To60Minor: 0,
        days61To90Minor: 0,
        days90PlusMinor: 0,
        unclassifiedMinor: 0,
        totalDueMinor: due
      };

      let agedFromInvoices = 0;
      let oldestInvoiceDate: string | null = null;

      for (const inv of invoices) {
        if (!oldestInvoiceDate) {
          oldestInvoiceDate = inv.invoiceDate.toISOString().split('T')[0] || null;
        }

        const invDue = inv.outstandingMinor;
        if (invDue <= 0) continue;

        if (!inv.dueDate) {
          aging.unclassifiedMinor = Money.add(aging.unclassifiedMinor, invDue);
        } else {
          const dueMs = inv.dueDate.getTime();
          const diffDays = Math.floor((asOfMs - dueMs) / (24 * 60 * 60 * 1000));

          if (diffDays <= 0) {
            aging.currentMinor = Money.add(aging.currentMinor, invDue);
          } else if (diffDays <= 30) {
            aging.days1To30Minor = Money.add(aging.days1To30Minor, invDue);
          } else if (diffDays <= 60) {
            aging.days31To60Minor = Money.add(aging.days31To60Minor, invDue);
          } else if (diffDays <= 90) {
            aging.days61To90Minor = Money.add(aging.days61To90Minor, invDue);
          } else {
            aging.days90PlusMinor = Money.add(aging.days90PlusMinor, invDue);
          }
        }
        agedFromInvoices = Money.add(agedFromInvoices, invDue);
      }

      // If customer subledger balance exceeds aged invoices (e.g. direct Khata entries, opening balances),
      // the remainder is unclassified (never assume overdue).
      if (due > agedFromInvoices) {
        const unclassifiedRemainder = Money.subtract(due, agedFromInvoices);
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

      customerItems.push({
        contactId: cAgg._id,
        displayName: contact?.displayName || 'Unknown Customer',
        phone: contact?.phone || null,
        receivableDueMinor: due,
        aging,
        oldestInvoiceDate,
        lastPaymentDate: cAgg.lastTransactionDate ? cAgg.lastTransactionDate.toISOString().split('T')[0] : null
      });
    }

    // Sort customers descending by outstanding due
    customerItems.sort((a, b) => b.receivableDueMinor - a.receivableDueMinor);

    const isReconciled = totalReceivableMinor === glAccountsReceivableMinor;
    const reconciliationDifferenceMinor = Math.abs(totalReceivableMinor - glAccountsReceivableMinor);

    return {
      businessId: businessPublicId,
      currency: CurrencyCode.BDT,
      asOfDate: asOfDateStr,
      generatedAt: new Date().toISOString(),
      totalReceivableMinor,
      glAccountsReceivableMinor,
      isReconciled,
      reconciliationDifferenceMinor,
      summaryAging,
      customers: customerItems,
      totalCustomersWithDue: customerItems.length
    };
  }
}
