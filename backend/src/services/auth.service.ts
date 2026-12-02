import type { Prisma, Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { hashPassword, verifyPassword } from '../utils/hash';
import { HttpError } from '../utils/httpError';
import { sanitizePlain } from '../utils/sanitize';
import { userPublicSelect } from '../utils/mappers';
import { issueTokens, revokeAllForUser, revokeRefreshToken, rotateRefreshToken } from './token.service';

let dummyHash: string | null = null;

async function dummyPasswordHash() {
  if (!dummyHash) dummyHash = await hashPassword('not-a-real-password');
  return dummyHash;
}

function publicUser(user: {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
  passwordHash: string;
}) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function registerPatient(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}) {
  const email = input.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    throw new HttpError(409, 'Пользователь с таким email уже зарегистрирован', null, {
      email: 'Этот email уже используется',
    });
  }
  const user = await prisma.user.create({
    data: {
      email,
      fullName: sanitizePlain(input.fullName),
      phone: sanitizePlain(input.phone),
      passwordHash: await hashPassword(input.password),
      role: 'patient',
    },
    select: userPublicSelect,
  });
  const tokens = await issueTokens(user);
  return { user, ...tokens };
}

export async function login(emailRaw: string, password: string) {
  const email = emailRaw.toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  const hash = user?.passwordHash ?? (await dummyPasswordHash());
  const ok = await verifyPassword(password, hash);
  if (!user || !ok) {
    throw new HttpError(401, 'Неверный email или пароль', null, {
      email: 'Проверьте email и пароль',
      password: 'Проверьте email и пароль',
    });
  }
  await prisma.refreshToken.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const safe = publicUser(user);
  const tokens = await issueTokens(safe);
  return { user: safe, ...tokens };
}

export async function refresh(refreshToken: string) {
  return rotateRefreshToken(refreshToken);
}

export async function logout(refreshToken: string | undefined) {
  await revokeRefreshToken(refreshToken);
}

export async function me(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: userPublicSelect });
  if (!user) throw new HttpError(401, 'Пользователь не найден');
  return user;
}

export async function updateProfile(userId: string, fullName: string, phone: string) {
  return prisma.user.update({
    where: { id: userId },
    data: { fullName: sanitizePlain(fullName), phone: sanitizePlain(phone) },
    select: userPublicSelect,
  });
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(401, 'Пользователь не найден');
  const ok = await verifyPassword(currentPassword, user.passwordHash);
  if (!ok) {
    throw new HttpError(400, 'Текущий пароль указан неверно', null, {
      currentPassword: 'Текущий пароль указан неверно',
    });
  }
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(newPassword) },
  });
  await revokeAllForUser(userId);
  const safe = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: userPublicSelect });
  const tokens = await issueTokens(safe);
  return { user: safe, ...tokens };
}

export async function assertRoleAvailable(userId: string, nextRole: Role, tx: Prisma.TransactionClient = prisma) {
  const current = await tx.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (current?.role === 'admin' && nextRole !== 'admin') {
    const admins = await tx.user.count({ where: { role: 'admin' } });
    if (admins <= 1) {
      throw new HttpError(400, 'Нельзя снять роль с единственного администратора', null, {
        role: 'В системе должен остаться хотя бы один администратор',
      });
    }
  }
}
