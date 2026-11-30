import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { requestIdMiddleware } from './middleware/requestId';
import { errorHandler } from './middleware/errorHandler';
import { healthRouter } from './modules/health/health.routes';
import { authRouter } from './modules/auth/auth.routes';
import { businessRouter } from './modules/businesses/business.routes';
import { accountingRouter } from './modules/accounting/accounting.routes';
import { contactRouter } from './modules/contacts/contact.routes';
import { khataRouter } from './modules/khata/khata.routes';
import { cashboxRouter } from './modules/cashbox/cashbox.routes';
import { inventoryRouter } from './modules/inventory/inventory.routes';
import { salesRouter } from './modules/sales/sales.routes';
import { purchasesRouter } from './modules/purchases/purchases.routes';
import { invoicesRouter } from './modules/invoices/invoices.routes';
import { posRouter } from './modules/pos/pos.routes';
import { reportsRouter } from './modules/reports/reports.routes';
import { businessNoteRouter } from './modules/business-notes/business-note.routes';
import { messagingRouter } from './modules/messaging/messaging.routes';
import { reminderRouter } from './modules/reminders/reminder.routes';
import { businessSettingsRouter } from './modules/business-settings/business-settings.routes';
import { backupRouter } from './modules/backups/backup.routes';

export const createApp = (): Express => {
  const app = express();

  // Security Headers
  app.use(helmet());

  // CORS Configuration
  const devOrigins = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173'
  ];
  const configuredOrigins = (env.CORS_ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const allowedOrigins = Array.from(
    new Set([
      ...(env.NODE_ENV !== 'production' ? devOrigins : []),
      ...configuredOrigins
    ])
  );

  const corsOptions: cors.CorsOptions = {
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin) {
        return callback(null, true);
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-business-id',
      'x-request-id',
      'x-idempotency-key',
      'Accept',
      'Origin',
      'X-Requested-With'
    ],
    exposedHeaders: ['x-request-id'],
    optionsSuccessStatus: 204
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  // Cookie Parser
  app.use(cookieParser(env.COOKIE_SECRET));

  // Body Parsing
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Tracing Middleware
  app.use(requestIdMiddleware);

  // API Routes (versioned under /api/v1)
  app.use(env.API_PREFIX, healthRouter);
  app.use(env.API_PREFIX, authRouter);
  app.use(env.API_PREFIX, businessRouter);
  app.use(env.API_PREFIX, accountingRouter);
  app.use(env.API_PREFIX, contactRouter);
  app.use(env.API_PREFIX, khataRouter);
  app.use(env.API_PREFIX, cashboxRouter);
  app.use(env.API_PREFIX, inventoryRouter);
  app.use(`${env.API_PREFIX}/businesses/:businessId/sales`, salesRouter);
  app.use(`${env.API_PREFIX}/businesses/:businessId/purchases`, purchasesRouter);
  app.use(`${env.API_PREFIX}/businesses/:businessId/invoices`, invoicesRouter);
  app.use(`${env.API_PREFIX}/businesses/:businessId/pos`, posRouter);
  app.use(`${env.API_PREFIX}/businesses/:businessId/reports`, reportsRouter);
  app.use(env.API_PREFIX, businessNoteRouter);
  app.use(env.API_PREFIX, messagingRouter);
  app.use(env.API_PREFIX, reminderRouter);
  app.use(env.API_PREFIX, businessSettingsRouter);
  app.use(env.API_PREFIX, backupRouter);

  // Fallback for undefined routes
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: `Route ${req.method} ${req.path} not found`
      },
      meta: {
        requestId: req.id || 'unknown',
        timestamp: new Date().toISOString()
      }
    });
  });

  // Centralized Error Handling
  app.use(errorHandler);

  return app;
};
