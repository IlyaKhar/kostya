import * as appointmentService from '../services/appointment.service';
import * as patientService from '../services/patient.service';
import { asyncHandler } from '../utils/asyncHandler';

export const dashboard = asyncHandler(async (req, res) => {
  res.json(await patientService.dashboard(req.user!.id));
});

export const listDoctors = asyncHandler(async (_req, res) => {
  res.json({ items: await appointmentService.listDoctors() });
});

export const slots = asyncHandler(async (_req, res) => {
  const { params, query } = res.locals.input;
  res.json(await appointmentService.getSlots(params.id, query.date));
});

export const listAppointments = asyncHandler(async (req, res) => {
  res.json(await appointmentService.listPatientAppointments(req.user!.id, res.locals.input.query));
});

export const createAppointment = asyncHandler(async (req, res) => {
  const item = await appointmentService.createPatientAppointment(req.user!.id, res.locals.input.body);
  res.status(201).json(item);
});

export const cancelAppointment = asyncHandler(async (req, res) => {
  res.json(await appointmentService.cancelOwnAppointment(req.user!.id, res.locals.input.params.id));
});

export const listRecords = asyncHandler(async (req, res) => {
  res.json(await patientService.listOwnRecords(req.user!.id, res.locals.input.query));
});

export const listResults = asyncHandler(async (req, res) => {
  res.json(await patientService.listOwnResults(req.user!.id, res.locals.input.query));
});

export const doctorAppointments = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  res.json(await appointmentService.listDoctorAppointments(req.doctorId!, page, limit));
});

export const doctorStatus = asyncHandler(async (req, res) => {
  const { params, body } = res.locals.input;
  res.json(await appointmentService.updateDoctorAppointmentStatus(req.doctorId!, params.id, body.status));
});

export const doctorRecord = asyncHandler(async (req, res) => {
  const record = await patientService.createDoctorRecord(req.doctorId!, res.locals.input.body);
  res.status(201).json(record);
});

export const doctorResult = asyncHandler(async (req, res) => {
  const result = await patientService.createDoctorResult(req.doctorId!, {
    ...res.locals.input.body,
    recordId: res.locals.input.body.recordId || undefined,
  });
  res.status(201).json(result);
});
