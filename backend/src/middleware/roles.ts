import type { Role } from '@prisma/client';
import type { RequestHandler } from 'express';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { HttpError } from '../utils/httpError';

export const roleRequired =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(new HttpError(401, 'Требуется авторизация'));
    if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Недостаточно прав'));
    return next();
  };

export const loadDoctorProfile = asyncHandler(async (req, _res, next) => {
  if (!req.user) throw new HttpError(401, 'Требуется авторизация');
  const doctor = await prisma.doctor.findUnique({
    where: { userId: req.user.id },
    select: { id: true },
  });
  if (!doctor) throw new HttpError(403, 'Профиль врача не найден');
  req.doctorId = doctor.id;
  next();
});
