import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { PurchasesService } from './purchases.service';
import { PurchasePaymentType } from '@techytally/contracts';

const lineItemSchema = z.object({
  productPublicId: z.string().optional(),
  productName: z.string().optional(),
  sku: z.string().optional(),
  quantity: z.number().positive(),
  unit: z.string().optional(),
  unitPriceMinor: z.number().int().nonnegative(),
  lineDiscountMinor: z.number().int().nonnegative().optional()
});

const createPurchaseInvoiceSchema = z.object({
  supplierPublicId: z.string().optional(),
  supplierInvoiceReference: z.string().optional(),
  purchaseDate: z.string().optional(),
  dueDate: z.string().optional(),
  paymentType: z.nativeEnum(PurchasePaymentType),
  lineItems: z.array(lineItemSchema).min(1),
  discountMinor: z.number().int().nonnegative().optional(),
  description: z.string().optional(),
  issueImmediately: z.boolean().optional()
});

const updatePurchaseInvoiceSchema = z.object({
  supplierPublicId: z.string().optional(),
  supplierInvoiceReference: z.string().optional(),
  purchaseDate: z.string().optional(),
  dueDate: z.string().optional(),
  paymentType: z.nativeEnum(PurchasePaymentType).optional(),
  lineItems: z.array(lineItemSchema).min(1).optional(),
  discountMinor: z.number().int().nonnegative().optional(),
  description: z.string().optional()
});

const recordPaymentSchema = z.object({
  amountMinor: z.number().int().positive(),
  paymentDate: z.string().optional(),
  paymentMethod: z.enum(['CASH', 'BANK']),
  description: z.string().optional(),
  receiptNumber: z.string().optional()
});

export async function createPurchaseInvoice(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const businessId = req.params.businessId!;
    const userId = req.user!.publicId;
    const validated = createPurchaseInvoiceSchema.parse(req.body);
    const idempotencyKey = (req.headers['x-idempotency-key'] as string) || undefined;

    const invoice = await PurchasesService.createPurchaseInvoice(
      businessId,
      userId,
      validated,
      idempotencyKey,
      { ipAddress: req.ip, userAgent: req.headers['user-agent'] }
    );

    res.status(201).json({
      success: true,
      data: invoice,
      meta: {
        requestId: req.id || 'system',
        timestamp: new Date().toISOString()
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function listPurchaseInvoices(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const businessId = req.params.businessId!;
    const { status, paymentStatus, paymentType, supplierPublicId, search, page, limit } = req.query;

    const result = await PurchasesService.listPurchaseInvoices(businessId, {
      status: status as any,
      paymentStatus: paymentStatus as any,
      paymentType: paymentType as any,
      supplierPublicId: supplierPublicId as string,
      search: search as string,
      page: page ? parseInt(page as string, 10) : undefined,
      limit: limit ? parseInt(limit as string, 10) : undefined
    });

    res.status(200).json({
      success: true,
      data: result,
      meta: {
        requestId: req.id || 'system',
        timestamp: new Date().toISOString()
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function getPurchaseInvoice(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const businessId = req.params.businessId!;
    const invoiceId = req.params.invoiceId!;
    const invoice = await PurchasesService.getPurchaseInvoice(businessId, invoiceId);

    res.status(200).json({
      success: true,
      data: invoice,
      meta: {
        requestId: req.id || 'system',
        timestamp: new Date().toISOString()
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function updatePurchaseInvoice(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const businessId = req.params.businessId!;
    const invoiceId = req.params.invoiceId!;
    const userId = req.user!.publicId;
    const validated = updatePurchaseInvoiceSchema.parse(req.body);

    const invoice = await PurchasesService.updatePurchaseInvoice(
      businessId,
      invoiceId,
      userId,
      validated,
      { ipAddress: req.ip, userAgent: req.headers['user-agent'] }
    );

    res.status(200).json({
      success: true,
      data: invoice,
      meta: {
        requestId: req.id || 'system',
        timestamp: new Date().toISOString()
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function issuePurchaseInvoice(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const businessId = req.params.businessId!;
    const invoiceId = req.params.invoiceId!;
    const userId = req.user!.publicId;

    const invoice = await PurchasesService.issuePurchaseInvoice(
      businessId,
      invoiceId,
      userId,
      { ipAddress: req.ip, userAgent: req.headers['user-agent'] }
    );

    res.status(200).json({
      success: true,
      data: invoice,
      meta: {
        requestId: req.id || 'system',
        timestamp: new Date().toISOString()
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function recordPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const businessId = req.params.businessId!;
    const invoiceId = req.params.invoiceId!;
    const userId = req.user!.publicId;
    const validated = recordPaymentSchema.parse(req.body);
    const idempotencyKey = (req.headers['x-idempotency-key'] as string) || undefined;

    const invoice = await PurchasesService.recordPayment(
      businessId,
      invoiceId,
      userId,
      validated,
      idempotencyKey,
      { ipAddress: req.ip, userAgent: req.headers['user-agent'] }
    );

    res.status(200).json({
      success: true,
      data: invoice,
      meta: {
        requestId: req.id || 'system',
        timestamp: new Date().toISOString()
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function getPurchasesSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const businessId = req.params.businessId!;
    const summary = await PurchasesService.getPurchasesSummary(businessId);

    res.status(200).json({
      success: true,
      data: summary,
      meta: {
        requestId: req.id || 'system',
        timestamp: new Date().toISOString()
      }
    });
  } catch (err) {
    next(err);
  }
}
