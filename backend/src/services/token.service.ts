import type { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import { randomId, sha256 } from '../utils/hash';
import { HttpError } from '../utils/httpError';
import { userPublicSelect } from '../utils/mappers';

function signAccess(user: { id: string; role: Role; email: string }) {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, env.jwtSecret, {
    expiresIn: env.accessTtlSec,
  });
}

export async function issueTokens(user: { id: string; role: Role; email: string }) {
  const accessToken = signAccess(user);
  const jti = randomId();
  const refreshToken = jwt.sign({ sub: user.id, jti }, env.jwtRefreshSecret, {
    expiresIn: env.refreshTtlSec,
  });
  await prisma.refreshToken.create({
    data: {
      id: jti,
      userId: user.id,
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + env.refreshTtlSec * 1000),
    },
  });
  return { accessToken, refreshToken };
}

export async function revokeRefreshToken(refreshToken: string | undefined) {
  if (!refreshToken) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: sha256(refreshToken) },
    data: { revoked: true },
  });
}

export async function revokeAllForUser(userId: string) {
  await prisma.refreshToken.updateMany({ where: { userId, revoked: false }, data: { revoked: true } });
}

export async function rotateRefreshToken(refreshToken: string) {
  let userId = '';
  let jti = '';
  try {
    const decoded = jwt.verify(refreshToken, env.jwtRefreshSecret);
    if (typeof decoded === 'string' || typeof decoded.sub !== 'string' || typeof decoded.jti !== 'string') {
      throw new Error('bad');
    }
    userId = decoded.sub;
    jti = decoded.jti;
  } catch {
    throw new HttpError(401, 'Сессия истекла, войдите снова');
  }

  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(refreshToken) } });
  if (!row || row.revoked || row.expiresAt < new Date() || row.userId !== userId || row.id !== jti) {
    if (userId) await revokeAllForUser(userId);
    throw new HttpError(401, 'Сессия недействительна, войдите снова');
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: userPublicSelect });
  if (!user) throw new HttpError(401, 'Пользователь не найден');
  await prisma.refreshToken.update({ where: { id: row.id }, data: { revoked: true } });
  const tokens = await issueTokens(user);
  return { user, ...tokens };
}
