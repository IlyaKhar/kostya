import { prisma } from '../lib/prisma';
import { parseDateInput, slotDate } from '../utils/datetime';
import { HttpError } from '../utils/httpError';
import { sanitizePlain, sanitizeUrl } from '../utils/sanitize';
import { notify } from './notification.service';

function range(from?: string, to?: string) {
  if (!from && !to) return undefined;
  return {
    ...(from ? { gte: slotDate(from, '00:00') } : {}),
    ...(to ? { lte: slotDate(to, '23:59') } : {}),
  };
}

export async function dashboard(patientId: string) {
  const now = new Date();
  const [nextAppointment, recentResults, unreadNotifications, unreadCount] = await Promise.all([
    prisma.appointment.findFirst({
      where: { patientId, scheduledAt: { gte: now }, status: { in: ['pending', 'confirmed'] } },
      orderBy: { scheduledAt: 'asc' },
      select: {
        id: true,
        scheduledAt: true,
        status: true,
        notes: true,
        doctor: {
          select: {
            id: true,
            specialization: true,
            cabinet: true,
            user: { select: { fullName: true } },
          },
        },
      },
    }),
    prisma.testResult.findMany({
      where: { patientId },
      orderBy: { resultDate: 'desc' },
      take: 3,
      select: {
        id: true,
        testName: true,
        resultValue: true,
        referenceRange: true,
        resultDate: true,
        status: true,
      },
    }),
    prisma.notification.findMany({
      where: { userId: patientId, isRead: false },
      orderBy: { createdAt: 'desc' },
      take: 4,
      select: { id: true, title: true, body: true, isRead: true, createdAt: true },
    }),
    prisma.notification.count({ where: { userId: patientId, isRead: false } }),
  ]);

  return {
    nextAppointment: nextAppointment
      ? {
          id: nextAppointment.id,
          scheduledAt: nextAppointment.scheduledAt,
          status: nextAppointment.status,
          notes: nextAppointment.notes,
          doctor: {
            id: nextAppointment.doctor.id,
            fullName: nextAppointment.doctor.user.fullName,
            specialization: nextAppointment.doctor.specialization,
            cabinet: nextAppointment.doctor.cabinet,
          },
        }
      : null,
    recentResults,
    unreadNotifications,
    unreadCount,
  };
}

const recordSelect = {
  id: true,
  diagnosis: true,
  prescription: true,
  recordDate: true,
  attachmentsUrl: true,
  doctor: {
    select: {
      id: true,
      specialization: true,
      cabinet: true,
      user: { select: { fullName: true } },
    },
  },
  appointment: { select: { id: true, scheduledAt: true, status: true } },
} as const;

export async function listOwnRecords(
  patientId: string,
  query: { page: number; limit: number; doctorId?: string; from?: string; to?: string },
) {
  const where = {
    patientId,
    ...(query.doctorId ? { doctorId: query.doctorId } : {}),
    ...(range(query.from, query.to) ? { recordDate: range(query.from, query.to) } : {}),
  };
  const [total, rows] = await prisma.$transaction([
    prisma.medicalRecord.count({ where }),
    prisma.medicalRecord.findMany({
      where,
      select: recordSelect,
      orderBy: { recordDate: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);
  return {
    items: rows.map((row) => ({
      id: row.id,
      diagnosis: row.diagnosis,
      prescription: row.prescription,
      recordDate: row.recordDate,
      attachmentsUrl: row.attachmentsUrl,
      appointment: row.appointment,
      doctor: {
        id: row.doctor.id,
        fullName: row.doctor.user.fullName,
        specialization: row.doctor.specialization,
        cabinet: row.doctor.cabinet,
      },
    })),
    total,
    page: query.page,
    limit: query.limit,
  };
}

export async function listOwnResults(
  patientId: string,
  query: { page: number; limit: number; status?: 'ready' | 'processing'; from?: string; to?: string },
) {
  const where = {
    patientId,
    ...(query.status ? { status: query.status } : {}),
    ...(range(query.from, query.to) ? { resultDate: range(query.from, query.to) } : {}),
  };
  const [total, items] = await prisma.$transaction([
    prisma.testResult.count({ where }),
    prisma.testResult.findMany({
      where,
      orderBy: { resultDate: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: {
        id: true,
        testName: true,
        resultValue: true,
        referenceRange: true,
        resultDate: true,
        status: true,
        record: { select: { id: true, diagnosis: true } },
      },
    }),
  ]);
  return { items, total, page: query.page, limit: query.limit };
}

export async function createDoctorRecord(
  doctorId: string,
  input: { appointmentId: string; diagnosis: string; prescription: string; attachmentsUrl?: string | null },
) {
  const appointment = await prisma.appointment.findUnique({ where: { id: input.appointmentId } });
  if (!appointment || appointment.doctorId !== doctorId) throw new HttpError(404, 'Запись не найдена');
  if (appointment.status === 'cancelled') {
    throw new HttpError(400, 'Нельзя добавить карту к отменённому приёму');
  }
  const existing = await prisma.medicalRecord.findUnique({ where: { appointmentId: appointment.id }, select: { id: true } });
  if (existing) throw new HttpError(409, 'Медкарта для этого приёма уже создана', null, { appointmentId: 'Карта уже есть' });
  const record = await prisma.medicalRecord.create({
    data: {
      patientId: appointment.patientId,
      doctorId,
      appointmentId: appointment.id,
      diagnosis: sanitizePlain(input.diagnosis, true),
      prescription: sanitizePlain(input.prescription, true),
      recordDate: appointment.scheduledAt,
      attachmentsUrl: sanitizeUrl(input.attachmentsUrl),
    },
    select: { id: true, diagnosis: true, patientId: true },
  });
  if (appointment.status === 'confirmed' || appointment.status === 'pending') {
    await prisma.appointment.update({ where: { id: appointment.id }, data: { status: 'completed' } });
  }
  await notify(record.patientId, 'Обновлена медицинская карта', `Добавлен диагноз: ${record.diagnosis}`);
  return record;
}

export async function createDoctorResult(
  doctorId: string,
  input: {
    patientId: string;
    recordId?: string;
    testName: string;
    resultValue: string;
    referenceRange: string;
    resultDate: string;
    status: 'ready' | 'processing';
  },
) {
  const patientLink = await prisma.appointment.findFirst({
    where: { doctorId, patientId: input.patientId },
    select: { id: true },
  });
  if (!patientLink) throw new HttpError(403, 'Этот пациент не записан к вам');
  if (input.recordId) {
    const record = await prisma.medicalRecord.findFirst({
      where: { id: input.recordId, doctorId, patientId: input.patientId },
      select: { id: true },
    });
    if (!record) throw new HttpError(404, 'Медкарта не найдена');
  }
  const result = await prisma.testResult.create({
    data: {
      patientId: input.patientId,
      recordId: input.recordId || null,
      testName: sanitizePlain(input.testName),
      resultValue: sanitizePlain(input.resultValue),
      referenceRange: sanitizePlain(input.referenceRange),
      resultDate: /^\d{4}-\d{2}-\d{2}$/.test(input.resultDate)
        ? parseDateInput(`${input.resultDate}T12:00`, 'resultDate')
        : parseDateInput(input.resultDate, 'resultDate'),
      status: input.status,
    },
    select: {
      id: true,
      testName: true,
      resultValue: true,
      referenceRange: true,
      resultDate: true,
      status: true,
      patientId: true,
    },
  });
  if (result.status === 'ready') {
    await notify(result.patientId, 'Результат анализа готов', `${result.testName}: ${result.resultValue}`);
  }
  return result;
}
