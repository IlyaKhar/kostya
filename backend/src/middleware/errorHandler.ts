import { Prisma } from '@prisma/client';
import type { ErrorRequestHandler } from 'express';
import { HttpError } from '../utils/httpError';
import { renderStatusPage } from '../utils/httpPages';

function wantsHtml(reqPath: string, accept: string | undefined) {
  if (reqPath.startsWith('/api')) return false;
  return Boolean(accept && accept.includes('text/html'));
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = String(err.meta?.target ?? '');
      const errors = target.includes('email') ? { email: 'Email уже используется' } : undefined;
      return res.status(409).json({
        error: 'Запись с такими данными уже существует',
        details: null,
        ...(errors ? { errors } : {}),
      });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Запись не найдена', details: null });
    }
    if (err.code === 'P2003') {
      return res.status(409).json({
        error: 'Нельзя выполнить операцию: есть связанные данные',
        details: null,
      });
    }
  }

  const status = err instanceof HttpError ? err.status : 500;
  const message = status === 500 ? 'Внутренняя ошибка сервера' : err.message || 'Ошибка';
  if (status === 500) {
    console.error(err);
  }

  if (wantsHtml(req.originalUrl, req.headers.accept)) {
    const title = status === 500 ? 'Ошибка сервера' : 'Ошибка';
    return res
      .status(status)
      .type('html')
      .send(renderStatusPage(status, title, status === 500 ? 'Мы уже разбираемся. Попробуйте обновить страницу позже.' : message));
  }

  return res.status(status).json({
    error: message,
    details: err instanceof HttpError ? err.details ?? null : null,
    ...(err instanceof HttpError && err.errors ? { errors: err.errors } : {}),
  });
};
