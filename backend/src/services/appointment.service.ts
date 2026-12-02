import type { AppointmentStatus, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { clinicWeekday, SLOT_TIMES, slotDate } from '../utils/datetime';
import { HttpError } from '../utils/httpError';
import { appointmentInclude, mapAppointment } from '../utils/mappers';
import { sanitizePlain } from '../utils/sanitize';
import { notify } from './notification.service';

const activeStatuses: AppointmentStatus[] = ['pending', 'confirmed'];

export async function listDoctors(specialization?: string) {
  const doctors = await prisma.doctor.findMany({
    where: specialization ? { specialization: { contains: specialization, mode: 'insensitive' } } : undefined,
    orderBy: { specialization: 'asc' },
    select: {
      id: true,
      specialization: true,
      cabinet: true,
      bio: true,
      user: { select: { fullName: true } },
    },
  });
  return doctors.map((doctor) => ({
    id: doctor.id,
    fullName: doctor.user.fullName,
    specialization: doctor.specialization,
    cabinet: doctor.cabinet,
    bio: doctor.bio,
  }));
}

export async function getSlots(doctorId: string, date: string) {
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId }, select: { id: true } });
  if (!doctor) throw new HttpError(404, 'Врач не найден');
  const weekday = clinicWeekday(date);
  if (weekday === 0 || weekday === 6) {
    return { date, slots: [] as { time: string; scheduledAt: string; available: boolean }[], closed: true };
  }
  const dayStart = slotDate(date, '00:00');
  const dayEnd = slotDate(date, '23:59');
  const busy = await prisma.appointment.findMany({
    where: {
      doctorId,
      scheduledAt: { gte: dayStart, lte: dayEnd },
      status: { in: activeStatuses },
    },
    select: { scheduledAt: true },
  });
  const busyTimes = new Set(busy.map((item) => item.scheduledAt.getTime()));
  const now = Date.now();
  const slots = SLOT_TIMES.map((time) => {
    const at = slotDate(date, time);
    return {
      time,
      scheduledAt: at.toISOString(),
      available: at.getTime() > now && !busyTimes.has(at.getTime()),
    };
  });
  return { date, slots, closed: false };
}

export async function listPatientAppointments(
  patientId: string,
  query: { scope: 'upcoming' | 'past' | 'all'; status?: AppointmentStatus; page: number; limit: number },
) {
  const now = new Date();
  const where: Prisma.AppointmentWhereInput = { patientId };
  if (query.status) where.status = query.status;
  if (query.scope === 'upcoming') {
    where.scheduledAt = { gte: now };
    where.status = query.status ?? { in: activeStatuses };
  } else if (query.scope === 'past') {
    where.OR = [{ scheduledAt: { lt: now } }, { status: { in: ['completed', 'cancelled'] } }];
  }
  const [total, rows] = await prisma.$transaction([
    prisma.appointment.count({ where }),
    prisma.appointment.findMany({
      where,
      include: appointmentInclude,
      orderBy: { scheduledAt: query.scope === 'upcoming' ? 'asc' : 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);
  return { items: rows.map(mapAppointment), total, page: query.page, limit: query.limit };
}

export async function createPatientAppointment(
  patientId: string,
  input: { doctorId: string; date: string; scheduledAt: string; notes: string },
) {
  const slots = await getSlots(input.doctorId, input.date);
  const slot = slots.slots.find((item) => item.scheduledAt === input.scheduledAt);
  if (!slot?.available) {
    throw new HttpError(400, 'Выбранное время недоступно', null, {
      scheduledAt: 'Выберите свободный слот',
    });
  }
  const scheduledAt = new Date(slot.scheduledAt);
  const created = await prisma.$transaction(async (tx) => {
    const doctorBusy = await tx.appointment.findFirst({
      where: { doctorId: input.doctorId, scheduledAt, status: { in: activeStatuses } },
      select: { id: true },
    });
    if (doctorBusy) throw new HttpError(409, 'Это время уже занято', null, { scheduledAt: 'Слот только что заняли' });
    const ownBusy = await tx.appointment.findFirst({
      where: { patientId, scheduledAt, status: { in: activeStatuses } },
      select: { id: true },
    });
    if (ownBusy) {
      throw new HttpError(409, 'У вас уже есть запись на это время', null, {
        scheduledAt: 'Выберите другое время',
      });
    }
    return tx.appointment.create({
      data: {
        patientId,
        doctorId: input.doctorId,
        scheduledAt,
        notes: sanitizePlain(input.notes, true),
        status: 'pending',
      },
      include: appointmentInclude,
    });
  });
  await notify(
    patientId,
    'Заявка на приём отправлена',
    `Вы записались к врачу ${created.doctor.user.fullName}. Статус: ожидает подтверждения.`,
  );
  return mapAppointment(created);
}

export async function cancelOwnAppointment(patientId: string, id: string) {
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: appointmentInclude,
  });
  if (!appointment || appointment.patientId !== patientId) {
    throw new HttpError(404, 'Запись не найдена');
  }
  if (appointment.status === 'completed' || appointment.status === 'cancelled') {
    throw new HttpError(400, 'Эту запись уже нельзя отменить', null, { status: 'Запись завершена или уже отменена' });
  }
  const updated = await prisma.appointment.update({
    where: { id },
    data: { status: 'cancelled' },
    include: appointmentInclude,
  });
  await notify(patientId, 'Запись отменена', `Приём к врачу ${updated.doctor.user.fullName} отменён.`);
  return mapAppointment(updated);
}

export async function listDoctorAppointments(doctorId: string, page: number, limit: number) {
  const where = { doctorId };
  const [total, rows] = await prisma.$transaction([
    prisma.appointment.count({ where }),
    prisma.appointment.findMany({
      where,
      include: appointmentInclude,
      orderBy: { scheduledAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);
  return { items: rows.map(mapAppointment), total, page, limit };
}

const doctorTransitions: Record<string, AppointmentStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
};

export async function updateDoctorAppointmentStatus(doctorId: string, id: string, status: AppointmentStatus) {
  const appointment = await prisma.appointment.findUnique({ where: { id } });
  if (!appointment || appointment.doctorId !== doctorId) throw new HttpError(404, 'Запись не найдена');
  const allowed = doctorTransitions[appointment.status] ?? [];
  if (!allowed.includes(status)) {
    throw new HttpError(400, 'Недопустимая смена статуса', null, { status: 'Этот переход статуса недоступен' });
  }
  const updated = await prisma.appointment.update({
    where: { id },
    data: { status },
    include: appointmentInclude,
  });
  const title =
    status === 'confirmed' ? 'Запись подтверждена' : status === 'cancelled' ? 'Запись отменена клиникой' : 'Приём завершён';
  await notify(
    updated.patientId,
    title,
    `Приём у врача ${updated.doctor.user.fullName}: ${title.toLowerCase()}.`,
  );
  return mapAppointment(updated);
}
