/**
 * @techytally/contracts - Business Identity, Membership & RBAC Contracts
 */

export enum BusinessRole {
  OWNER = 'OWNER',
  MANAGER = 'MANAGER',
  ACCOUNTANT = 'ACCOUNTANT',
  CASHIER = 'CASHIER',
  VIEWER = 'VIEWER'
}

export enum BusinessPermission {
  BUSINESS_VIEW = 'business:view',
  BUSINESS_MANAGE = 'business:manage',
  MEMBERS_VIEW = 'members:view',
  MEMBERS_MANAGE = 'members:manage',
  LEDGER_READ = 'ledger:read',
  LEDGER_WRITE = 'ledger:write',
  REPORTS_VIEW = 'reports:view',
  REPORTS_READ = 'reports:read',
  REPORTS_FINANCIAL = 'reports:financial',
  REPORTS_OWNER = 'reports:owner',
  REPORTS_EXPORT = 'reports:export',
  ACCOUNTING_READ = 'accounting:read',
  ACCOUNTING_MANAGE = 'accounting:manage',
  ACCOUNTING_POST = 'accounting:post',
  ACCOUNTING_REVERSE = 'accounting:reverse',
  CONTACTS_READ = 'contacts:read',
  CONTACTS_MANAGE = 'contacts:manage',
  KHATA_READ = 'khata:read',
  KHATA_POST = 'khata:post',
  KHATA_REVERSE = 'khata:reverse',
  CASHBOX_READ = 'cashbox:read',
  CASHBOX_POST = 'cashbox:post',
  CASHBOX_MANAGE = 'cashbox:manage',
  CASHBOX_RECONCILE = 'cashbox:reconcile',
  CASHBOX_REVERSE = 'cashbox:reverse',
  INVENTORY_READ = 'inventory:read',
  INVENTORY_MANAGE = 'inventory:manage',
  INVENTORY_ADJUST = 'inventory:adjust',
  INVENTORY_VALUATION = 'inventory:valuation',
  SALES_READ = 'sales:read',
  SALES_CREATE = 'sales:create',
  SALES_ISSUE = 'sales:issue',
  SALES_MANAGE = 'sales:manage',
  PURCHASES_READ = 'purchases:read',
  PURCHASES_CREATE = 'purchases:create',
  PURCHASES_ISSUE = 'purchases:issue',
  PURCHASES_MANAGE = 'purchases:manage',
  INVOICES_READ = 'invoices:read',
  INVOICES_MANAGE = 'invoices:manage',
  POS_READ = 'pos:read',
  POS_CHECKOUT = 'pos:checkout',
  POS_MANAGE = 'pos:manage',
  POS_REPORTS = 'pos:reports',
  POS_SESSIONS = 'pos:sessions',
  NOTES_READ = 'notes:read',
  NOTES_MANAGE = 'notes:manage',
  REMINDERS_READ = 'reminders:read',
  REMINDERS_MANAGE = 'reminders:manage',
  REMINDERS_SEND = 'reminders:send',
  MESSAGING_READ = 'messaging:read',
  MESSAGING_MANAGE = 'messaging:manage',
  BUSINESS_SETTINGS_READ = 'business-settings:read',
  BUSINESS_SETTINGS_MANAGE = 'business-settings:manage',
  BACKUP_STATUS = 'backup:status'
}

export const ROLE_PERMISSIONS: Record<BusinessRole, BusinessPermission[]> = {
  [BusinessRole.OWNER]: [
    BusinessPermission.BUSINESS_VIEW,
    BusinessPermission.BUSINESS_MANAGE,
    BusinessPermission.MEMBERS_VIEW,
    BusinessPermission.MEMBERS_MANAGE,
    BusinessPermission.LEDGER_READ,
    BusinessPermission.LEDGER_WRITE,
    BusinessPermission.REPORTS_VIEW,
    BusinessPermission.REPORTS_READ,
    BusinessPermission.REPORTS_FINANCIAL,
    BusinessPermission.REPORTS_OWNER,
    BusinessPermission.REPORTS_EXPORT,
    BusinessPermission.ACCOUNTING_READ,
    BusinessPermission.ACCOUNTING_MANAGE,
    BusinessPermission.ACCOUNTING_POST,
    BusinessPermission.ACCOUNTING_REVERSE,
    BusinessPermission.CONTACTS_READ,
    BusinessPermission.CONTACTS_MANAGE,
    BusinessPermission.KHATA_READ,
    BusinessPermission.KHATA_POST,
    BusinessPermission.KHATA_REVERSE,
    BusinessPermission.CASHBOX_READ,
    BusinessPermission.CASHBOX_POST,
    BusinessPermission.CASHBOX_MANAGE,
    BusinessPermission.CASHBOX_RECONCILE,
    BusinessPermission.CASHBOX_REVERSE,
    BusinessPermission.INVENTORY_READ,
    BusinessPermission.INVENTORY_MANAGE,
    BusinessPermission.INVENTORY_ADJUST,
    BusinessPermission.INVENTORY_VALUATION,
    BusinessPermission.SALES_READ,
    BusinessPermission.SALES_CREATE,
    BusinessPermission.SALES_ISSUE,
    BusinessPermission.SALES_MANAGE,
    BusinessPermission.PURCHASES_READ,
    BusinessPermission.PURCHASES_CREATE,
    BusinessPermission.PURCHASES_ISSUE,
    BusinessPermission.PURCHASES_MANAGE,
    BusinessPermission.INVOICES_READ,
    BusinessPermission.INVOICES_MANAGE,
    BusinessPermission.POS_READ,
    BusinessPermission.POS_CHECKOUT,
    BusinessPermission.POS_MANAGE,
    BusinessPermission.POS_REPORTS,
    BusinessPermission.POS_SESSIONS,
    BusinessPermission.NOTES_READ,
    BusinessPermission.NOTES_MANAGE,
    BusinessPermission.REMINDERS_READ,
    BusinessPermission.REMINDERS_MANAGE,
    BusinessPermission.REMINDERS_SEND,
    BusinessPermission.MESSAGING_READ,
    BusinessPermission.MESSAGING_MANAGE,
    BusinessPermission.BUSINESS_SETTINGS_READ,
    BusinessPermission.BUSINESS_SETTINGS_MANAGE,
    BusinessPermission.BACKUP_STATUS
  ],
  [BusinessRole.MANAGER]: [
    BusinessPermission.BUSINESS_VIEW,
    BusinessPermission.MEMBERS_VIEW,
    BusinessPermission.MEMBERS_MANAGE,
    BusinessPermission.LEDGER_READ,
    BusinessPermission.LEDGER_WRITE,
    BusinessPermission.REPORTS_VIEW,
    BusinessPermission.REPORTS_READ,
    BusinessPermission.REPORTS_FINANCIAL,
    BusinessPermission.REPORTS_EXPORT,
    BusinessPermission.ACCOUNTING_READ,
    BusinessPermission.ACCOUNTING_POST,
    BusinessPermission.ACCOUNTING_REVERSE,
    BusinessPermission.CONTACTS_READ,
    BusinessPermission.CONTACTS_MANAGE,
    BusinessPermission.KHATA_READ,
    BusinessPermission.KHATA_POST,
    BusinessPermission.KHATA_REVERSE,
    BusinessPermission.CASHBOX_READ,
    BusinessPermission.CASHBOX_POST,
    BusinessPermission.CASHBOX_MANAGE,
    BusinessPermission.CASHBOX_RECONCILE,
    BusinessPermission.CASHBOX_REVERSE,
    BusinessPermission.INVENTORY_READ,
    BusinessPermission.INVENTORY_MANAGE,
    BusinessPermission.INVENTORY_ADJUST,
    BusinessPermission.INVENTORY_VALUATION,
    BusinessPermission.SALES_READ,
    BusinessPermission.SALES_CREATE,
    BusinessPermission.SALES_ISSUE,
    BusinessPermission.SALES_MANAGE,
    BusinessPermission.PURCHASES_READ,
    BusinessPermission.PURCHASES_CREATE,
    BusinessPermission.PURCHASES_ISSUE,
    BusinessPermission.PURCHASES_MANAGE,
    BusinessPermission.INVOICES_READ,
    BusinessPermission.INVOICES_MANAGE,
    BusinessPermission.POS_READ,
    BusinessPermission.POS_CHECKOUT,
    BusinessPermission.POS_MANAGE,
    BusinessPermission.POS_REPORTS,
    BusinessPermission.POS_SESSIONS,
    BusinessPermission.NOTES_READ,
    BusinessPermission.NOTES_MANAGE,
    BusinessPermission.REMINDERS_READ,
    BusinessPermission.REMINDERS_MANAGE,
    BusinessPermission.REMINDERS_SEND,
    BusinessPermission.MESSAGING_READ,
    BusinessPermission.MESSAGING_MANAGE,
    BusinessPermission.BUSINESS_SETTINGS_READ,
    BusinessPermission.BACKUP_STATUS
  ],
  [BusinessRole.ACCOUNTANT]: [
    BusinessPermission.BUSINESS_VIEW,
    BusinessPermission.MEMBERS_VIEW,
    BusinessPermission.LEDGER_READ,
    BusinessPermission.LEDGER_WRITE,
    BusinessPermission.REPORTS_VIEW,
    BusinessPermission.REPORTS_READ,
    BusinessPermission.REPORTS_FINANCIAL,
    BusinessPermission.REPORTS_EXPORT,
    BusinessPermission.ACCOUNTING_READ,
    BusinessPermission.ACCOUNTING_POST,
    BusinessPermission.ACCOUNTING_REVERSE,
    BusinessPermission.CONTACTS_READ,
    BusinessPermission.CONTACTS_MANAGE,
    BusinessPermission.KHATA_READ,
    BusinessPermission.KHATA_POST,
    BusinessPermission.KHATA_REVERSE,
    BusinessPermission.CASHBOX_READ,
    BusinessPermission.CASHBOX_POST,
    BusinessPermission.CASHBOX_RECONCILE,
    BusinessPermission.CASHBOX_REVERSE,
    BusinessPermission.INVENTORY_READ,
    BusinessPermission.INVENTORY_VALUATION,
    BusinessPermission.SALES_READ,
    BusinessPermission.SALES_CREATE,
    BusinessPermission.SALES_ISSUE,
    BusinessPermission.PURCHASES_READ,
    BusinessPermission.PURCHASES_CREATE,
    BusinessPermission.PURCHASES_ISSUE,
    BusinessPermission.INVOICES_READ,
    BusinessPermission.INVOICES_MANAGE,
    BusinessPermission.POS_READ,
    BusinessPermission.POS_REPORTS,
    BusinessPermission.NOTES_READ,
    BusinessPermission.NOTES_MANAGE,
    BusinessPermission.REMINDERS_READ,
    BusinessPermission.REMINDERS_MANAGE,
    BusinessPermission.REMINDERS_SEND,
    BusinessPermission.MESSAGING_READ,
    BusinessPermission.BUSINESS_SETTINGS_READ
  ],
  [BusinessRole.CASHIER]: [
    BusinessPermission.BUSINESS_VIEW,
    BusinessPermission.LEDGER_WRITE,
    BusinessPermission.ACCOUNTING_READ,
    BusinessPermission.CONTACTS_READ,
    BusinessPermission.KHATA_READ,
    BusinessPermission.KHATA_POST,
    BusinessPermission.CASHBOX_READ,
    BusinessPermission.CASHBOX_POST,
    BusinessPermission.INVENTORY_READ,
    BusinessPermission.SALES_READ,
    BusinessPermission.SALES_CREATE,
    BusinessPermission.SALES_ISSUE,
    BusinessPermission.INVOICES_READ,
    BusinessPermission.POS_READ,
    BusinessPermission.POS_CHECKOUT,
    BusinessPermission.POS_SESSIONS,
    BusinessPermission.NOTES_READ,
    BusinessPermission.REMINDERS_READ,
    BusinessPermission.MESSAGING_READ
  ],
  [BusinessRole.VIEWER]: [
    BusinessPermission.BUSINESS_VIEW,
    BusinessPermission.REPORTS_VIEW,
    BusinessPermission.REPORTS_READ,
    BusinessPermission.ACCOUNTING_READ,
    BusinessPermission.CONTACTS_READ,
    BusinessPermission.KHATA_READ,
    BusinessPermission.CASHBOX_READ,
    BusinessPermission.INVENTORY_READ,
    BusinessPermission.SALES_READ,
    BusinessPermission.PURCHASES_READ,
    BusinessPermission.INVOICES_READ,
    BusinessPermission.POS_READ,
    BusinessPermission.NOTES_READ,
    BusinessPermission.REMINDERS_READ,
    BusinessPermission.MESSAGING_READ,
    BusinessPermission.BUSINESS_SETTINGS_READ
  ]
};

export interface BusinessPublic {
  id: string; // publicId (biz_...)
  name: string;
  businessType: string;
  category?: string;
  ownerUserId: string; // user publicId
  phone?: string;
  address?: string;
  currency: string;
  timezone: string;
  preferredLanguage: 'bn' | 'en';
  status: 'active' | 'suspended';
  createdAt: string;
  updatedAt: string;
}

export interface BusinessMembershipPublic {
  businessId: string; // business publicId
  userId: string; // user publicId
  role: BusinessRole;
  status: 'active' | 'suspended';
  permissions: BusinessPermission[];
  joinedAt: string;
}

export interface CreateBusinessRequest {
  name: string;
  businessType: string;
  category?: string;
  phone?: string;
  address?: string;
  currency?: string;
  timezone?: string;
  preferredLanguage?: 'bn' | 'en';
}

export interface UpdateBusinessRequest {
  name?: string;
  category?: string;
  phone?: string;
  address?: string;
  preferredLanguage?: 'bn' | 'en';
}
