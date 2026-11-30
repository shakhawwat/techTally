import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { SalesService } from './sales.service';
import { SalePaymentType } from '@techytally/contracts';

const lineItemSchema = z.object({
  productPublicId: z.string().optional(),
  productName: z.string().optional(),
  sku: z.string().optional(),
  quantity: z.number().positive(),
  unit: z.string().optional(),
  unitPriceMinor: z.number().int().nonnegative(),
  lineDiscountMinor: z.number().int().nonnegative().optional()
});

const createSalesInvoiceSchema = z.object({
  customerPublicId: z.string().optional(),
  invoiceDate: z.string().optional(),
  dueDate: z.string().optional(),
  paymentType: z.nativeEnum(SalePaymentType),
  lineItems: z.array(lineItemSchema).min(1),
  discountMinor: z.number().int().nonnegative().optional(),
  description: z.string().optional(),
  issueImmediately: z.boolean().optional()
});

const updateSalesInvoiceSchema = z.object({
  customerPublicId: z.string().optional(),
  invoiceDate: z.string().optional(),
  dueDate: z.string().optional(),
  paymentType: z.nativeEnum(SalePaymentType).optional(),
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

export async function createSalesInvoice(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const businessId = req.params.businessId!;
    const userId = req.user!.publicId;
    const validated = createSalesInvoiceSchema.parse(req.body);
    const idempotencyKey = (req.headers['x-idempotency-key'] as string) || undefined;

    const invoice = await SalesService.createSalesInvoice(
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

export async function listSalesInvoices(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const businessId = req.params.businessId!;
    const { status, paymentStatus, paymentType, customerPublicId, search, page, limit } = req.query;

    const result = await SalesService.listSalesInvoices(businessId, {
      status: status as any,
      paymentStatus: paymentStatus as any,
      paymentType: paymentType as any,
      customerPublicId: customerPublicId as string,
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

export async function getSalesInvoice(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { businessId, invoiceId } = req.params;
    const invoice = await SalesService.getSalesInvoice(businessId!, invoiceId!);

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

export async function updateSalesInvoice(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { businessId, invoiceId } = req.params;
    const userId = req.user!.publicId;
    const validated = updateSalesInvoiceSchema.parse(req.body);

    const invoice = await SalesService.updateSalesInvoice(
      businessId!,
      invoiceId!,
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

export async function issueSalesInvoice(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { businessId, invoiceId } = req.params;
    const userId = req.user!.publicId;

    const invoice = await SalesService.issueSalesInvoice(
      businessId!,
      invoiceId!,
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
    const { businessId, invoiceId } = req.params;
    const userId = req.user!.publicId;
    const validated = recordPaymentSchema.parse(req.body);
    const idempotencyKey = (req.headers['x-idempotency-key'] as string) || undefined;

    const invoice = await SalesService.recordPayment(
      businessId!,
      invoiceId!,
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

export async function getSalesSummary(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const businessId = req.params.businessId!;
    const summary = await SalesService.getSalesSummary(businessId);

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
