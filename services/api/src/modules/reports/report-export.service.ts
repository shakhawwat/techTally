import { Money } from '../../shared/money';

export class ReportExportService {
  /**
   * Sanitizes cell values to prevent CSV formula injection attacks
   * Characters =, +, -, @ at the beginning of a cell can be executed as formulas in Excel.
   */
  public static sanitizeCsvCell(value: any): string {
    if (value == null) return '';
    let str = String(value).trim();

    // Prevent formula injection
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }

    // Escape quotes and wrap in quotes if contains comma, quote, or newline
    if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
      return `"${str.replace(/"/g, '""')}"`;
    }

    return str;
  }

  /**
   * Formats a row of cells into a RFC 4180 compliant CSV line
   */
  public static formatRow(row: any[]): string {
    return row.map((cell) => this.sanitizeCsvCell(cell)).join(',');
  }

  /**
   * Builds a complete UTF-8 CSV with Byte Order Mark (\uFEFF) for Bengali compatibility
   */
  public static buildCsv(headers: string[], rows: any[][]): string {
    const BOM = '\uFEFF';
    const headerLine = this.formatRow(headers);
    const dataLines = rows.map((r) => this.formatRow(r)).join('\r\n');
    return `${BOM}${headerLine}\r\n${dataLines}`;
  }

  /**
   * Exports Profit & Loss statement to structured CSV
   */
  public static exportProfitLossToCsv(pnl: any): string {
    const headers = ['Category', 'Account Code', 'Account Name', 'Amount (BDT)'];
    const rows: any[][] = [];

    // Revenue
    for (const line of pnl.revenue.accounts) {
      rows.push(['Revenue', line.accountCode, line.accountName, line.formattedAmount]);
    }
    rows.push(['Total Revenue', '', '', Money.formatMinorToDecimal(pnl.revenue.totalRevenueMinor)]);

    // COGS
    for (const line of pnl.costOfGoodsSold.accounts) {
      rows.push(['Cost of Goods Sold', line.accountCode, line.accountName, line.formattedAmount]);
    }
    rows.push(['Total COGS', '', '', Money.formatMinorToDecimal(pnl.costOfGoodsSold.totalCogsMinor)]);
    rows.push(['Gross Profit', '', '', Money.formatMinorToDecimal(pnl.grossProfitMinor)]);

    // Operating Expenses
    for (const line of pnl.operatingExpenses.accounts) {
      rows.push(['Operating Expense', line.accountCode, line.accountName, line.formattedAmount]);
    }
    rows.push(['Total Operating Expenses', '', '', Money.formatMinorToDecimal(pnl.operatingExpenses.totalExpensesMinor)]);

    // Net Profit
    rows.push(['Net Profit', '', '', Money.formatMinorToDecimal(pnl.netProfitMinor)]);

    return this.buildCsv(headers, rows);
  }

  /**
   * Exports Customer Receivables to structured CSV
   */
  public static exportReceivablesToCsv(report: any): string {
    const headers = [
      'Customer ID',
      'Customer Name',
      'Phone',
      'Total Due (BDT)',
      'Current',
      '1-30 Days',
      '31-60 Days',
      '61-90 Days',
      '90+ Days',
      'Unclassified'
    ];

    const rows: any[][] = report.customers.map((c: any) => [
      c.contactId,
      c.displayName,
      c.phone || '',
      Money.formatMinorToDecimal(c.receivableDueMinor),
      Money.formatMinorToDecimal(c.aging.currentMinor),
      Money.formatMinorToDecimal(c.aging.days1To30Minor),
      Money.formatMinorToDecimal(c.aging.days31To60Minor),
      Money.formatMinorToDecimal(c.aging.days61To90Minor),
      Money.formatMinorToDecimal(c.aging.days90PlusMinor),
      Money.formatMinorToDecimal(c.aging.unclassifiedMinor)
    ]);

    rows.push([
      'TOTAL',
      '',
      '',
      Money.formatMinorToDecimal(report.totalReceivableMinor),
      Money.formatMinorToDecimal(report.summaryAging.currentMinor),
      Money.formatMinorToDecimal(report.summaryAging.days1To30Minor),
      Money.formatMinorToDecimal(report.summaryAging.days31To60Minor),
      Money.formatMinorToDecimal(report.summaryAging.days61To90Minor),
      Money.formatMinorToDecimal(report.summaryAging.days90PlusMinor),
      Money.formatMinorToDecimal(report.summaryAging.unclassifiedMinor)
    ]);

    return this.buildCsv(headers, rows);
  }

  /**
   * Exports Balance Sheet statement to structured CSV
   */
  public static exportBalanceSheetToCsv(bs: any): string {
    const headers = ['Category', 'Account Code', 'Account Name', 'Amount (BDT)'];
    const rows: any[][] = [];

    // Current Assets
    for (const line of bs.assets.currentAssets) {
      rows.push(['Current Asset', line.accountCode, line.accountName, line.formattedAmount]);
    }
    for (const line of bs.assets.nonCurrentAssets) {
      rows.push(['Non-Current Asset', line.accountCode, line.accountName, line.formattedAmount]);
    }
    rows.push(['TOTAL ASSETS', '', '', Money.formatMinorToDecimal(bs.assets.totalAssetsMinor)]);

    // Liabilities
    for (const line of bs.liabilities.currentLiabilities) {
      rows.push(['Current Liability', line.accountCode, line.accountName, line.formattedAmount]);
    }
    for (const line of bs.liabilities.nonCurrentLiabilities) {
      rows.push(['Non-Current Liability', line.accountCode, line.accountName, line.formattedAmount]);
    }
    rows.push(['TOTAL LIABILITIES', '', '', Money.formatMinorToDecimal(bs.liabilities.totalLiabilitiesMinor)]);

    // Equity
    for (const line of bs.equity.contributedCapital) {
      rows.push(['Owner Capital', line.accountCode, line.accountName, line.formattedAmount]);
    }
    for (const line of bs.equity.openingBalanceEquity) {
      rows.push(['Opening Balance Equity', line.accountCode, line.accountName, line.formattedAmount]);
    }
    for (const line of bs.equity.drawings) {
      rows.push(['Owner Drawings', line.accountCode, line.accountName, line.formattedAmount]);
    }
    for (const line of bs.equity.retainedEarnings) {
      rows.push(['Retained Earnings', line.accountCode, line.accountName, line.formattedAmount]);
    }
    rows.push(['Current Period Earnings', '', '', Money.formatMinorToDecimal(bs.equity.currentPeriodEarningsMinor)]);
    rows.push(['TOTAL EQUITY', '', '', Money.formatMinorToDecimal(bs.equity.totalEquityMinor)]);
    rows.push(['TOTAL LIABILITIES & EQUITY', '', '', Money.formatMinorToDecimal(bs.totalLiabilitiesAndEquityMinor)]);

    return this.buildCsv(headers, rows);
  }

  /**
   * Exports Trial Balance to structured CSV
   */
  public static exportTrialBalanceToCsv(tb: any): string {
    const headers = ['Account Code', 'Account Name', 'Debit (BDT)', 'Credit (BDT)'];
    const rows: any[][] = [];

    for (const entry of tb.entries) {
      rows.push([
        entry.accountCode,
        entry.accountName,
        Money.formatMinorToDecimal(entry.debitBalance || 0),
        Money.formatMinorToDecimal(entry.creditBalance || 0)
      ]);
    }

    const diff = Math.abs((tb.totalDebit || 0) - (tb.totalCredit || 0));
    rows.push([
      'TOTAL',
      tb.isBalanced ? 'BALANCED' : `IMBALANCE: ${Money.formatMinorToDecimal(diff)} BDT`,
      Money.formatMinorToDecimal(tb.totalDebit || 0),
      Money.formatMinorToDecimal(tb.totalCredit || 0)
    ]);

    return this.buildCsv(headers, rows);
  }
}
