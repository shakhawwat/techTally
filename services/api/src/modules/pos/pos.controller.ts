import { Request, Response, NextFunction } from 'express';
import { POSService } from './pos.service';
import {
  CreateTerminalSchema,
  OpenSessionSchema,
  CloseSessionSchema,
  CalculateCartSchema,
  CheckoutSchema
} from './pos.validation';

export const searchProducts = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const query = typeof req.query.q === 'string' ? req.query.q : undefined;
    const categoryPublicId =
      typeof req.query.category === 'string' ? req.query.category : undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : undefined;

    const products = await POSService.searchProducts(businessId, {
      query,
      categoryPublicId,
      limit
    });

    res.json({
      success: true,
      data: products,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const calculateCart = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    let validated;
    try {
      validated = CalculateCartSchema.parse(req.body);
    } catch (zodErr: any) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: zodErr.message, details: zodErr.issues },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
      return;
    }

    const result = await POSService.calculateCart(businessId, validated);

    res.json({
      success: true,
      data: result,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const checkout = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const userId = req.user?.publicId;
    if (!userId) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
      return;
    }

    let validated;
    try {
      validated = CheckoutSchema.parse(req.body);
    } catch (zodErr: any) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: zodErr.message, details: zodErr.issues },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
      return;
    }
    const idempotencyKey =
      (req.headers['x-idempotency-key'] as string) || (req.body.idempotencyKey as string) || undefined;

    const auditMetadata = {
      ipAddress: req.ip || undefined,
      userAgent: req.get('user-agent') || undefined
    };

    const checkoutRecord = await POSService.checkout(
      businessId,
      userId,
      validated,
      idempotencyKey,
      auditMetadata
    );

    res.status(201).json({
      success: true,
      data: checkoutRecord,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const listTransactions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const {
      startDate,
      endDate,
      terminalPublicId,
      cashierPublicId,
      customerPublicId,
      checkoutType,
      paymentStatus,
      search,
      page,
      limit
    } = req.query;

    const result = await POSService.listTransactions(businessId, {
      startDate: typeof startDate === 'string' ? startDate : undefined,
      endDate: typeof endDate === 'string' ? endDate : undefined,
      terminalPublicId: typeof terminalPublicId === 'string' ? terminalPublicId : undefined,
      cashierPublicId: typeof cashierPublicId === 'string' ? cashierPublicId : undefined,
      customerPublicId: typeof customerPublicId === 'string' ? customerPublicId : undefined,
      checkoutType: checkoutType as any,
      paymentStatus: typeof paymentStatus === 'string' ? paymentStatus : undefined,
      search: typeof search === 'string' ? search : undefined,
      page: page ? parseInt(page as string, 10) : undefined,
      limit: limit ? parseInt(limit as string, 10) : undefined
    });

    res.json({
      success: true,
      data: result.data,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit
      },
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getTransaction = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const transactionId = req.params.id!;

    const transaction = await POSService.getTransaction(businessId, transactionId);

    res.json({
      success: true,
      data: transaction,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getReceipt = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const receiptRef = req.params.id!;

    const receipt = await POSService.getReceipt(businessId, receiptRef);

    res.json({
      success: true,
      data: receipt,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getPOSSummary = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const dateStr = typeof req.query.date === 'string' ? req.query.date : undefined;

    const summary = await POSService.getSummary(businessId, dateStr);

    res.json({
      success: true,
      data: summary,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getDailyReport = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const startDate = typeof req.query.startDate === 'string' ? req.query.startDate : undefined;
    const endDate = typeof req.query.endDate === 'string' ? req.query.endDate : undefined;

    const report = await POSService.getDailyReport(businessId, { startDate, endDate });

    res.json({
      success: true,
      data: report,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const createTerminal = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const userId = req.user?.publicId;
    if (!userId) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
      return;
    }

    const validated = CreateTerminalSchema.parse(req.body);
    const terminal = await POSService.createTerminal(businessId, userId, validated);

    res.status(201).json({
      success: true,
      data: terminal,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const listTerminals = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const terminals = await POSService.listTerminals(businessId);

    res.json({
      success: true,
      data: terminals,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getTerminal = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const terminalId = req.params.id!;

    const terminal = await POSService.getTerminal(businessId, terminalId);

    res.json({
      success: true,
      data: terminal,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const openSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const userId = req.user?.publicId;
    if (!userId) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
      return;
    }

    const validated = OpenSessionSchema.parse(req.body);
    const session = await POSService.openSession(businessId, userId, validated);

    res.status(201).json({
      success: true,
      data: session,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const closeSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const userId = req.user?.publicId;
    if (!userId) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
      return;
    }

    const validated = CloseSessionSchema.parse(req.body);
    const sessionPublicId = req.body.sessionPublicId || req.params.id;

    if (!sessionPublicId) {
      res.status(400).json({
        success: false,
        error: { code: 'MISSING_SESSION_ID', message: 'Session ID is required.' },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
      return;
    }

    const session = await POSService.closeSession(
      businessId,
      sessionPublicId,
      userId,
      validated
    );

    res.json({
      success: true,
      data: session,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getActiveSession = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const userId = req.user?.publicId;
    if (!userId) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
        meta: { requestId: req.id, timestamp: new Date().toISOString() }
      });
      return;
    }

    const session = await POSService.getActiveSession(businessId, userId);

    res.json({
      success: true,
      data: session,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};

export const listSessions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const businessId = req.params.businessId!;
    const { terminalPublicId, status, limit } = req.query;

    const sessions = await POSService.listSessions(businessId, {
      terminalPublicId: typeof terminalPublicId === 'string' ? terminalPublicId : undefined,
      status: status as any,
      limit: limit ? parseInt(limit as string, 10) : undefined
    });

    res.json({
      success: true,
      data: sessions,
      meta: {
        requestId: req.id,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};
