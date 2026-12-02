import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { HttpError } from '../utils/httpError';

export const authRequired = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw new HttpError(401, 'Требуется авторизация');
  }
  const token = header.slice('Bearer '.length).trim();
  let userId = '';
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (typeof decoded === 'string' || typeof decoded.sub !== 'string') {
      throw new Error('bad token');
    }
    userId = decoded.sub;
  } catch {
    throw new HttpError(401, 'Сессия истекла, войдите снова');
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, email: true },
  });
  if (!user) throw new HttpError(401, 'Сессия недействительна');
  req.user = user;
  next();
});
