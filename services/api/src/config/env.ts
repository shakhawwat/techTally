import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    API_PORT: z.coerce.number().optional(),
    PORT: z.coerce.number().default(4000),
    API_PREFIX: z.string().default('/api/v1'),
    WEB_ORIGIN: z.string().default('http://localhost:3000'),
    CORS_ALLOWED_ORIGINS: z.string().optional(),
    CORS_ORIGIN: z.string().default('http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173'),

    // MongoDB configuration
    MONGODB_URI: z.string().default('mongodb://127.0.0.1:27019/techytally_dev?directConnection=true'),
    MONGODB_DB_NAME: z.string().default('techytally_dev'),
    MONGODB_DEBUG: z
      .string()
      .transform((val) => val === 'true')
      .default('false'),

    // Redis configuration
    REDIS_URL: z.string().optional(),
    REDIS_HOST: z.string().default('127.0.0.1'),
    REDIS_PORT: z.coerce.number().default(6380),
    REDIS_PASSWORD: z.string().optional(),

    // Auth & JWT configuration
    JWT_ACCESS_SECRET: z.string().default('dev_insecure_jwt_access_secret_techytally_32chars_min'),
    JWT_REFRESH_SECRET: z.string().default('dev_insecure_jwt_refresh_secret_techytally_32chars_min'),
    JWT_ACCESS_EXPIRY: z.string().default('15m'),
    JWT_REFRESH_EXPIRY_DAYS: z.coerce.number().default(7),
    JWT_ISSUER: z.string().default('techytally-api'),
    JWT_AUDIENCE: z.string().default('techytally-client'),
    COOKIE_SECRET: z.string().default('dev_cookie_signing_secret_techytally')
  })
  .refine(
    (data) => {
      if (data.NODE_ENV === 'production') {
        const isDefaultAccess = data.JWT_ACCESS_SECRET.includes('dev_insecure');
        const isDefaultRefresh = data.JWT_REFRESH_SECRET.includes('dev_insecure');
        return !isDefaultAccess && !isDefaultRefresh && data.JWT_ACCESS_SECRET.length >= 32;
      }
      return true;
    },
    {
      message: 'Production configuration requires secure, non-default JWT secrets of at least 32 characters.',
      path: ['JWT_ACCESS_SECRET']
    }
  );

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error('❌ Invalid environment configuration:', JSON.stringify(parsed.error.format(), null, 2));
  process.exit(1);
}

// Compute normalized port and origins
const rawEnv = parsed.data;
export const env = {
  ...rawEnv,
  PORT: rawEnv.API_PORT || rawEnv.PORT,
  CORS_ALLOWED_ORIGINS: rawEnv.CORS_ALLOWED_ORIGINS || rawEnv.CORS_ORIGIN
};
