import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
  details?: unknown;
}

export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';

  if (err.message) {
    if (err.message.includes('OVERPAYMENT_REJECTED')) {
      statusCode = 400;
      code = 'OVERPAYMENT_REJECTED';
    } else if (err.message.includes('IDEMPOTENCY_CONFLICT')) {
      statusCode = 409;
      code = 'IDEMPOTENCY_CONFLICT';
    } else if (
      err.message.includes('INVALID_TENDERED_AMOUNT') ||
      err.message.includes('CUSTOMER_REQUIRED') ||
      err.message.includes('CART_EMPTY') ||
      err.message.includes('LINE_ITEM_NAME_REQUIRED')
    ) {
      statusCode = 400;
      code = 'BAD_REQUEST';
    } else if (err.message.includes('CONTACT_NOT_FOUND')) {
      statusCode = 404;
      code = 'CONTACT_NOT_FOUND';
    } else if (err.message.includes('TRANSACTION_NOT_FOUND')) {
      statusCode = 404;
      code = 'TRANSACTION_NOT_FOUND';
    } else if (err.message.includes('ALREADY_REVERSED')) {
      statusCode = 400;
      code = 'ALREADY_REVERSED';
    } else if (err.message.includes('ACTIVE_SESSION_EXISTS')) {
      statusCode = 409;
      code = 'ACTIVE_SESSION_EXISTS';
    } else if (err.message.includes('NO_ACTIVE_SESSION') || err.message.includes('SESSION_ALREADY_CLOSED')) {
      statusCode = 400;
      code = err.message.includes('SESSION_ALREADY_CLOSED') ? 'SESSION_ALREADY_CLOSED' : 'NO_ACTIVE_SESSION';
    } else if (err.message.includes('SESSION_NOT_FOUND')) {
      statusCode = 404;
      code = 'SESSION_NOT_FOUND';
    } else if (err.message.includes('VOUCHER_NOT_FOUND')) {
      statusCode = 404;
      code = 'VOUCHER_NOT_FOUND';
    } else if (err.message.includes('CREDIT_LIMIT_EXCEEDED')) {
      statusCode = 400;
      code = 'CREDIT_LIMIT_EXCEEDED';
    } else if (err.message.includes('INVALID_MONEY_AMOUNT') || err.name === 'MoneyError') {
      statusCode = 400;
      code = 'INVALID_MONEY_AMOUNT';
    } else if (err.message.includes('CORS') || err.message.includes('not allowed by CORS')) {
      statusCode = 403;
      code = 'CORS_ORIGIN_FORBIDDEN';
    }
  }

  const requestId = req.id || 'unknown';

  const response = {
    success: false,
    error: {
      code,
      message: err.message || 'An unexpected internal error occurred',
      details: process.env.NODE_ENV === 'development' ? err.details || err.stack : undefined
    },
    meta: {
      requestId,
      timestamp: new Date().toISOString()
    }
  };

  // Structured log output
  // eslint-disable-next-line no-console
  console.error(`[${new Date().toISOString()}] [${requestId}] Error: ${err.message}`, {
    statusCode,
    code: err.code,
    stack: err.stack
  });

  res.status(statusCode).json(response);
};
