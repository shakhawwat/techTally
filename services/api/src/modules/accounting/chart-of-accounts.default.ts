import { AccountType, NormalBalanceSide } from '@techytally/contracts';

export interface DefaultAccountTemplate {
  code: string;
  name: string;
  type: AccountType;
  normalBalance: NormalBalanceSide;
  description: string;
}

export const DEFAULT_CHART_OF_ACCOUNTS: DefaultAccountTemplate[] = [
  {
    code: '1000',
    name: 'Cash on Hand',
    type: AccountType.ASSET,
    normalBalance: NormalBalanceSide.DEBIT,
    description: 'Physical cash held in cashbox drawer or store register'
  },
  {
    code: '1010',
    name: 'Bank',
    type: AccountType.ASSET,
    normalBalance: NormalBalanceSide.DEBIT,
    description: 'Commercial bank checking or current account funds'
  },
  {
    code: '1020',
    name: 'Payment Clearing',
    type: AccountType.ASSET,
    normalBalance: NormalBalanceSide.DEBIT,
    description: 'Digital wallet and merchant aggregator clearing (bKash, Nagad, POS)'
  },
  {
    code: '1100',
    name: 'Accounts Receivable',
    type: AccountType.ASSET,
    normalBalance: NormalBalanceSide.DEBIT,
    description: 'Amounts owed by customers on credit sales (Khata receivable)'
  },
  {
    code: '1200',
    name: 'Inventory',
    type: AccountType.ASSET,
    normalBalance: NormalBalanceSide.DEBIT,
    description: 'Valuation of merchandise and stock held for sale'
  },
  {
    code: '2000',
    name: 'Accounts Payable',
    type: AccountType.LIABILITY,
    normalBalance: NormalBalanceSide.CREDIT,
    description: 'Amounts owed to suppliers and vendors for goods and services'
  },
  {
    code: '2100',
    name: 'Tax Payable',
    type: AccountType.LIABILITY,
    normalBalance: NormalBalanceSide.CREDIT,
    description: 'Sales tax, VAT, or withholding tax obligations due to government'
  },
  {
    code: '3000',
    name: 'Owner Capital',
    type: AccountType.EQUITY,
    normalBalance: NormalBalanceSide.CREDIT,
    description: "Owner's cumulative capital invested in the enterprise"
  },
  {
    code: '3100',
    name: 'Owner Drawings',
    type: AccountType.EQUITY,
    normalBalance: NormalBalanceSide.DEBIT, // Contra equity has debit normal balance
    description: 'Owner withdrawals of cash or assets for personal use'
  },
  {
    code: '3900',
    name: 'Opening Balance Equity',
    type: AccountType.EQUITY,
    normalBalance: NormalBalanceSide.CREDIT,
    description: 'Offsetting equity for initial assets, debts, and ledger migration'
  },
  {
    code: '4000',
    name: 'Sales Revenue',
    type: AccountType.INCOME,
    normalBalance: NormalBalanceSide.CREDIT,
    description: 'Gross revenues earned from sales of products or services'
  },
  {
    code: '4100',
    name: 'Sales Returns',
    type: AccountType.INCOME,
    normalBalance: NormalBalanceSide.DEBIT, // Contra revenue has debit normal balance
    description: 'Customer refunds and returns on previously recorded sales'
  },
  {
    code: '5000',
    name: 'Cost of Goods Sold',
    type: AccountType.EXPENSE,
    normalBalance: NormalBalanceSide.DEBIT,
    description: 'Direct procurement cost of inventory items sold'
  },
  {
    code: '6000',
    name: 'Operating Expenses',
    type: AccountType.EXPENSE,
    normalBalance: NormalBalanceSide.DEBIT,
    description: 'General operational overhead (rent, electricity, salaries, supplies)'
  },
  {
    code: '6100',
    name: 'Payment Processing Fees',
    type: AccountType.EXPENSE,
    normalBalance: NormalBalanceSide.DEBIT,
    description: 'Merchant transaction charges for bKash, Nagad, card gateways'
  }
];
