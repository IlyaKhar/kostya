import type { Response } from 'express';
import * as authService from '../services/auth.service';
import { asyncHandler } from '../utils/asyncHandler';
import { clearRefreshCookie, REFRESH_COOKIE, setRefreshCookie } from '../utils/cookies';

function readRefresh(req: { cookies?: Record<string, string>; body?: { refreshToken?: string } }) {
  return req.cookies?.[REFRESH_COOKIE] || req.body?.refreshToken;
}

function sendAuth(res: Response, result: { user: unknown; accessToken: string; refreshToken: string }, status = 200) {
  setRefreshCookie(res, result.refreshToken);
  return res.status(status).json({ user: result.user, accessToken: result.accessToken });
}

export const register = asyncHandler(async (_req, res) => {
  const { fullName, email, phone, password } = res.locals.input.body;
  const result = await authService.registerPatient({ fullName, email, phone, password });
  sendAuth(res, result, 201);
});

export const login = asyncHandler(async (_req, res) => {
  const { email, password } = res.locals.input.body;
  const result = await authService.login(email, password);
  sendAuth(res, result);
});

export const refresh = asyncHandler(async (req, res) => {
  const token = readRefresh(req);
  if (!token) {
    res.status(401).json({ error: 'Сессия истекла, войдите снова', details: null });
    return;
  }
  const result = await authService.refresh(token);
  sendAuth(res, result);
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(readRefresh(req));
  clearRefreshCookie(res);
  res.json({ ok: true });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: await authService.me(req.user!.id) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, phone } = res.locals.input.body;
  const user = await authService.updateProfile(req.user!.id, fullName, phone);
  res.json({ user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = res.locals.input.body;
  const result = await authService.changePassword(req.user!.id, currentPassword, newPassword);
  sendAuth(res, result);
});
