import {
  listOwnNotifications,
  markAllRead,
  markRead,
  unreadCount,
} from '../services/notification.service';
import { asyncHandler } from '../utils/asyncHandler';

export const list = asyncHandler(async (req, res) => {
  const query = res.locals.input.query;
  res.json(await listOwnNotifications(req.user!.id, query.page, query.limit, query.unread));
});

export const count = asyncHandler(async (req, res) => {
  res.json(await unreadCount(req.user!.id));
});

export const readOne = asyncHandler(async (req, res) => {
  res.json(await markRead(req.user!.id, res.locals.input.params.id));
});

export const readAll = asyncHandler(async (req, res) => {
  res.json(await markAllRead(req.user!.id));
});
