import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET должен быть не короче 16 символов'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET должен быть не короче 16 символов'),
  CORS_ORIGIN: z.string().url(),
  BCRYPT_ROUNDS: z.coerce.number().int().min(12).max(15).default(12),
  PORT: z.coerce.number().int().positive().default(4000),
  SEED_ON_START: z.string().optional(),
  COOKIE_SECURE: z.string().optional(),
  NODE_ENV: z.string().optional(),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Некорректные переменные окружения', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment');
}

export const env = {
  databaseUrl: parsed.data.DATABASE_URL,
  jwtSecret: parsed.data.JWT_SECRET,
  jwtRefreshSecret: parsed.data.JWT_REFRESH_SECRET,
  corsOrigin: parsed.data.CORS_ORIGIN,
  bcryptRounds: parsed.data.BCRYPT_ROUNDS,
  port: parsed.data.PORT,
  nodeEnv: parsed.data.NODE_ENV ?? 'development',
  seedOnStart: parsed.data.SEED_ON_START !== 'false',
  cookieSecure: parsed.data.COOKIE_SECURE === 'true',
  accessTtlSec: 60 * 15,
  refreshTtlSec: 60 * 60 * 24 * 7,
};

export const CLINIC_OFFSET_MINUTES = 300;
export const SLOT_TIMES = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
  '13:00',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
];
