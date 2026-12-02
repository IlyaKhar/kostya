import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { HttpError } from '../utils/httpError';
import { sanitizePlain } from '../utils/sanitize';

type Db = Prisma.TransactionClient | typeof prisma;

export async function notify(userId: string, title: string, body: string, db: Db = prisma) {
  return db.notification.create({
    data: {
      userId,
      title: sanitizePlain(title),
      body: sanitizePlain(body, true),
    },
  });
}

export async function listOwnNotifications(userId: string, page: number, limit: number, unread?: 'true' | 'false') {
  const where = {
    userId,
    ...(unread === 'true' ? { isRead: false } : unread === 'false' ? { isRead: true } : {}),
  };
  const [total, items, unreadCount] = await prisma.$transaction([
    prisma.notification.count({ where }),
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: { id: true, title: true, body: true, isRead: true, createdAt: true },
    }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);
  return { items, total, page, limit, unreadCount };
}

export async function unreadCount(userId: string) {
  const count = await prisma.notification.count({ where: { userId, isRead: false } });
  return { count };
}

export async function markRead(userId: string, id: string) {
  const updated = await prisma.notification.updateMany({
    where: { id, userId },
    data: { isRead: true },
  });
  if (updated.count === 0) throw new HttpError(404, 'Уведомление не найдено');
  return unreadCount(userId);
}

export async function markAllRead(userId: string) {
  await prisma.notification.updateMany({ where: { userId, isRead: false }, data: { isRead: true } });
  return { count: 0 };
}
