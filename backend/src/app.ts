import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { asyncHandler } from './utils/asyncHandler';
import { renderStatusPage } from './utils/httpPages';
import { prisma } from './lib/prisma';
import adminRoutes from './routes/admin';
import appointmentRoutes from './routes/appointments';
import authRoutes from './routes/auth';
import doctorRoutes, { doctorWorkspace } from './routes/doctors';
import notificationRoutes from './routes/notifications';
import patientRoutes from './routes/patients';
import recordRoutes from './routes/records';
import resultRoutes from './routes/results';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || origin === env.corsOrigin) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.use((req, res, next) => {
    const started = Date.now();
    res.on('finish', () => {
      console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - started}ms`);
    });
    next();
  });

  app.get('/', (_req, res) => {
    res.json({ service: 'Здоровое тело API', health: '/api/health' });
  });

  app.get(
    '/api/health',
    asyncHandler(async (_req, res) => {
      try {
        await prisma.$queryRaw`SELECT 1`;
        res.json({ status: 'ok', db: 'up' });
      } catch {
        res.status(503).json({ error: 'База данных недоступна', details: null, status: 'degraded' });
      }
    }),
  );

  app.use('/api/auth', authRoutes);
  app.use('/api', patientRoutes);
  app.use('/api/doctors', doctorRoutes);
  app.use('/api/doctor', doctorWorkspace);
  app.use('/api/appointments', appointmentRoutes);
  app.use('/api/records', recordRoutes);
  app.use('/api/results', resultRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((req, res) => {
    if (req.originalUrl.startsWith('/api') || !req.headers.accept?.includes('text/html')) {
      res.status(404).json({ error: 'Маршрут не найден', details: null });
      return;
    }
    res.status(404).type('html').send(renderStatusPage(404, 'Страница не найдена', 'Такого адреса на сервере нет.'));
  });

  app.use(errorHandler);
  return app;
}
