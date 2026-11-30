import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission, InvoiceStatus } from '@techytally/contracts';
import { SalesInvoiceModel } from '../sales/sales-invoice.model';
import { PurchaseInvoiceModel } from '../purchases/purchase-invoice.model';

const router = Router({ mergeParams: true });

router.use(requireAuth);

/**
 * GET /invoices/outstanding
 * Returns outstanding customer receivables and supplier payables for the business.
 */
router.get(
  '/outstanding',
  requireTenant(BusinessPermission.INVOICES_READ),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const businessId = req.params.businessId!;

      const [salesOutstanding, purchaseOutstanding] = await Promise.all([
        SalesInvoiceModel.find({
          businessPublicId: businessId,
          invoiceStatus: InvoiceStatus.ISSUED,
          outstandingMinor: { $gt: 0 }
        }).sort({ dueDate: 1 }).limit(50),
        PurchaseInvoiceModel.find({
          businessPublicId: businessId,
          invoiceStatus: InvoiceStatus.ISSUED,
          outstandingMinor: { $gt: 0 }
        }).sort({ dueDate: 1 }).limit(50)
      ]);

      const totalSalesOutstandingMinor = salesOutstanding.reduce((acc, inv) => acc + inv.outstandingMinor, 0);
      const totalPurchaseOutstandingMinor = purchaseOutstanding.reduce((acc, inv) => acc + inv.outstandingMinor, 0);

      res.status(200).json({
        success: true,
        data: {
          totalReceivablesMinor: totalSalesOutstandingMinor,
          totalPayablesMinor: totalPurchaseOutstandingMinor,
          outstandingSalesInvoices: salesOutstanding.map((inv) => inv.toPublic()),
          outstandingPurchaseInvoices: purchaseOutstanding.map((inv) => inv.toPublic())
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /invoices/recent
 * Returns most recent sales and purchase invoices across the business.
 */
router.get(
  '/recent',
  requireTenant(BusinessPermission.INVOICES_READ),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const businessId = req.params.businessId!;
      const limit = Math.min(50, Math.max(1, req.query.limit ? parseInt(req.query.limit as string, 10) : 10));

      const [recentSales, recentPurchases] = await Promise.all([
        SalesInvoiceModel.find({ businessPublicId: businessId }).sort({ createdAt: -1 }).limit(limit),
        PurchaseInvoiceModel.find({ businessPublicId: businessId }).sort({ createdAt: -1 }).limit(limit)
      ]);

      res.status(200).json({
        success: true,
        data: {
          recentSalesInvoices: recentSales.map((inv) => inv.toPublic()),
          recentPurchaseInvoices: recentPurchases.map((inv) => inv.toPublic())
        },
        meta: {
          requestId: req.id || 'system',
          timestamp: new Date().toISOString()
        }
      });
    } catch (err) {
      next(err);
    }
  }
);

export const invoicesRouter = router;
