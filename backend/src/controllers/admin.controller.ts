import * as admin from '../services/admin.service';
import { asyncHandler } from '../utils/asyncHandler';

const isForce = (query: { force?: string }) => query.force === 'true';

export const stats = asyncHandler(async (_req, res) => {
  res.json(await admin.stats());
});

export const lookups = asyncHandler(async (_req, res) => {
  res.json(await admin.lookups());
});

export const listUsers = asyncHandler(async (_req, res) => {
  res.json(await admin.listUsers(res.locals.input.query));
});

export const createUser = asyncHandler(async (_req, res) => {
  res.status(201).json(await admin.createUser(res.locals.input.body));
});

export const updateUser = asyncHandler(async (_req, res) => {
  const { params, body } = res.locals.input;
  res.json(await admin.updateUser(params.id, { ...body, password: body.password || undefined }));
});

export const deleteUser = asyncHandler(async (_req, res) => {
  const { params, query } = res.locals.input;
  await admin.deleteUser(params.id, isForce(query));
  res.json({ ok: true });
});

export const listDoctors = asyncHandler(async (_req, res) => {
  res.json(await admin.listDoctors(res.locals.input.query));
});

export const createDoctor = asyncHandler(async (_req, res) => {
  res.status(201).json(await admin.createDoctor(res.locals.input.body));
});

export const updateDoctor = asyncHandler(async (_req, res) => {
  const { params, body } = res.locals.input;
  res.json(await admin.updateDoctor(params.id, { ...body, password: body.password || undefined }));
});

export const deleteDoctor = asyncHandler(async (_req, res) => {
  const { params, query } = res.locals.input;
  await admin.deleteDoctor(params.id, isForce(query));
  res.json({ ok: true });
});

export const listAppointments = asyncHandler(async (_req, res) => {
  res.json(await admin.listAppointments(res.locals.input.query));
});

export const createAppointment = asyncHandler(async (_req, res) => {
  res.status(201).json(await admin.createAppointment(res.locals.input.body));
});

export const updateAppointment = asyncHandler(async (_req, res) => {
  const { params, body } = res.locals.input;
  res.json(await admin.updateAppointment(params.id, body));
});

export const deleteAppointment = asyncHandler(async (_req, res) => {
  await admin.deleteAppointment(res.locals.input.params.id);
  res.json({ ok: true });
});

export const listRecords = asyncHandler(async (_req, res) => {
  res.json(await admin.listRecords(res.locals.input.query));
});

export const createRecord = asyncHandler(async (_req, res) => {
  const body = res.locals.input.body;
  res.status(201).json(await admin.createRecord({ ...body, appointmentId: body.appointmentId || undefined }));
});

export const updateRecord = asyncHandler(async (_req, res) => {
  const { params, body } = res.locals.input;
  res.json(await admin.updateRecord(params.id, { ...body, appointmentId: body.appointmentId || undefined }));
});

export const deleteRecord = asyncHandler(async (_req, res) => {
  await admin.deleteRecord(res.locals.input.params.id);
  res.json({ ok: true });
});

export const listResults = asyncHandler(async (_req, res) => {
  res.json(await admin.listResults(res.locals.input.query));
});

export const createResult = asyncHandler(async (_req, res) => {
  const body = res.locals.input.body;
  res.status(201).json(await admin.createResult({ ...body, recordId: body.recordId || undefined }));
});

export const updateResult = asyncHandler(async (_req, res) => {
  const { params, body } = res.locals.input;
  res.json(await admin.updateResult(params.id, { ...body, recordId: body.recordId || undefined }));
});

export const deleteResult = asyncHandler(async (_req, res) => {
  await admin.deleteResult(res.locals.input.params.id);
  res.json({ ok: true });
});

export const listNotifications = asyncHandler(async (_req, res) => {
  res.json(await admin.listNotifications(res.locals.input.query));
});

export const createNotification = asyncHandler(async (_req, res) => {
  res.status(201).json(await admin.createNotification(res.locals.input.body));
});

export const broadcast = asyncHandler(async (_req, res) => {
  res.status(201).json(await admin.broadcast(res.locals.input.body));
});

export const deleteNotification = asyncHandler(async (_req, res) => {
  await admin.deleteNotification(res.locals.input.params.id);
  res.json({ ok: true });
});
