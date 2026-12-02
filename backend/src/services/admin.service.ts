import type { AppointmentStatus, Prisma, Role, TestStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { parseDateInput } from '../utils/datetime';
import { hashPassword } from '../utils/hash';
import { HttpError } from '../utils/httpError';
import { appointmentInclude, mapAppointment, userPublicSelect } from '../utils/mappers';
import { sanitizePlain, sanitizeUrl } from '../utils/sanitize';
import { notify } from './notification.service';
import { revokeAllForUser } from './token.service';

function paging(page: number, limit: number) {
  return { skip: (page - 1) * limit, take: limit };
}

function cleanPhone(phone?: string | null) {
  if (!phone) return null;
  return sanitizePlain(phone);
}

function parseWhen(value: string, field: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return parseDateInput(`${value}T12:00`, field);
  return parseDateInput(value, field);
}

async function requirePatient(id: string) {
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true, fullName: true } });
  if (!user || user.role !== 'patient') {
    throw new HttpError(400, 'Выберите пациента', null, { patientId: 'Нужен пользователь с ролью пациента' });
  }
  return user;
}

async function requireDoctor(id: string) {
  const doctor = await prisma.doctor.findUnique({
    where: { id },
    select: { id: true, user: { select: { fullName: true } } },
  });
  if (!doctor) throw new HttpError(400, 'Врач не найден', null, { doctorId: 'Выберите врача' });
  return doctor;
}

export async function stats() {
  const [patients, doctors, appointments, pendingAppointments, readyResults, processingResults] = await Promise.all([
    prisma.user.count({ where: { role: 'patient' } }),
    prisma.doctor.count(),
    prisma.appointment.count(),
    prisma.appointment.count({ where: { status: 'pending' } }),
    prisma.testResult.count({ where: { status: 'ready' } }),
    prisma.testResult.count({ where: { status: 'processing' } }),
  ]);
  const byStatus = await prisma.appointment.groupBy({ by: ['status'], _count: { _all: true } });
  return {
    patients,
    doctors,
    appointments,
    pendingAppointments,
    readyResults,
    processingResults,
    appointmentsByStatus: byStatus.map((row) => ({ status: row.status, count: row._count._all })),
  };
}

export async function lookups() {
  const [patients, doctors, users] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'patient' },
      select: { id: true, fullName: true, email: true },
      orderBy: { fullName: 'asc' },
      take: 200,
    }),
    prisma.doctor.findMany({
      select: {
        id: true,
        specialization: true,
        user: { select: { fullName: true } },
      },
      orderBy: { specialization: 'asc' },
    }),
    prisma.user.findMany({
      select: { id: true, fullName: true, email: true, role: true },
      orderBy: { fullName: 'asc' },
      take: 300,
    }),
  ]);
  return {
    patients,
    users,
    doctors: doctors.map((doctor) => ({
      id: doctor.id,
      fullName: doctor.user.fullName,
      specialization: doctor.specialization,
    })),
  };
}

export async function listUsers(query: { page: number; limit: number; search: string; role?: Role }) {
  const where: Prisma.UserWhereInput = {
    ...(query.role ? { role: query.role } : {}),
    ...(query.search
      ? {
          OR: [
            { fullName: { contains: query.search, mode: 'insensitive' } },
            { email: { contains: query.search, mode: 'insensitive' } },
            { phone: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
  const [total, items] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: {
        ...userPublicSelect,
        doctorProfile: { select: { id: true, specialization: true, cabinet: true } },
      },
      orderBy: { createdAt: 'desc' },
      ...paging(query.page, query.limit),
    }),
  ]);
  return { items, total, page: query.page, limit: query.limit };
}

export async function createUser(input: {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  role: Role;
  specialization?: string;
  cabinet?: string;
  bio?: string;
}) {
  if (input.role === 'doctor' && (!input.specialization || !input.cabinet || !input.bio)) {
    throw new HttpError(400, 'Для врача заполните специализацию, кабинет и биографию', null, {
      specialization: 'Обязательно для роли врача',
      cabinet: 'Обязательно для роли врача',
      bio: 'Обязательно для роли врача',
    });
  }
  const email = input.email.toLowerCase();
  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      email,
      fullName: sanitizePlain(input.fullName),
      phone: cleanPhone(input.phone),
      passwordHash,
      role: input.role,
      ...(input.role === 'doctor'
        ? {
            doctorProfile: {
              create: {
                specialization: sanitizePlain(input.specialization || ''),
                cabinet: sanitizePlain(input.cabinet || ''),
                bio: sanitizePlain(input.bio || '', true),
              },
            },
          }
        : {}),
    },
    select: userPublicSelect,
  });
  return user;
}

export async function updateUser(
  id: string,
  input: {
    fullName: string;
    email: string;
    phone?: string;
    password?: string;
    role: Role;
    specialization?: string;
    cabinet?: string;
    bio?: string;
  },
) {
  const current = await prisma.user.findUnique({
    where: { id },
    include: { doctorProfile: true },
  });
  if (!current) throw new HttpError(404, 'Пользователь не найден');
  if (current.role === 'admin' && input.role !== 'admin') {
    const admins = await prisma.user.count({ where: { role: 'admin' } });
    if (admins <= 1) {
      throw new HttpError(400, 'Нельзя снять роль с единственного администратора', null, {
        role: 'Оставьте хотя бы одного администратора',
      });
    }
  }
  if (current.doctorProfile && input.role !== 'doctor') {
    throw new HttpError(400, 'Сначала удалите карточку врача', null, {
      role: 'У пользователя есть профиль врача',
    });
  }
  if (input.role === 'doctor' && !current.doctorProfile && (!input.specialization || !input.cabinet || !input.bio)) {
    throw new HttpError(400, 'Заполните данные врача', null, {
      specialization: 'Обязательно',
      cabinet: 'Обязательно',
      bio: 'Обязательно',
    });
  }
  const email = input.email.toLowerCase();
  const duplicate = await prisma.user.findFirst({ where: { email, NOT: { id } }, select: { id: true } });
  if (duplicate) throw new HttpError(409, 'Email уже используется', null, { email: 'Email уже используется' });

  const data: Prisma.UserUpdateInput = {
    fullName: sanitizePlain(input.fullName),
    email,
    phone: cleanPhone(input.phone),
    role: input.role,
  };
  if (input.password) data.passwordHash = await hashPassword(input.password);

  const user = await prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({ where: { id }, data, select: userPublicSelect });
    if (input.role === 'doctor' && !current.doctorProfile) {
      await tx.doctor.create({
        data: {
          userId: id,
          specialization: sanitizePlain(input.specialization || ''),
          cabinet: sanitizePlain(input.cabinet || ''),
          bio: sanitizePlain(input.bio || '', true),
        },
      });
    } else if (current.doctorProfile && input.specialization && input.cabinet && input.bio) {
      await tx.doctor.update({
        where: { id: current.doctorProfile.id },
        data: {
          specialization: sanitizePlain(input.specialization),
          cabinet: sanitizePlain(input.cabinet),
          bio: sanitizePlain(input.bio, true),
        },
      });
    }
    return updated;
  });
  if (input.password) await revokeAllForUser(id);
  return user;
}

async function clinicalCounts(userId: string, doctorId?: string) {
  const [appointments, records, results] = await Promise.all([
    prisma.appointment.count({
      where: doctorId ? { OR: [{ patientId: userId }, { doctorId }] } : { patientId: userId },
    }),
    prisma.medicalRecord.count({
      where: doctorId ? { OR: [{ patientId: userId }, { doctorId }] } : { patientId: userId },
    }),
    prisma.testResult.count({ where: { patientId: userId } }),
  ]);
  return appointments + records + results;
}

export async function deleteUser(id: string, force: boolean) {
  const user = await prisma.user.findUnique({ where: { id }, include: { doctorProfile: true } });
  if (!user) throw new HttpError(404, 'Пользователь не найден');
  if (user.role === 'admin') {
    const admins = await prisma.user.count({ where: { role: 'admin' } });
    if (admins <= 1) throw new HttpError(400, 'Нельзя удалить единственного администратора');
  }
  const links = await clinicalCounts(id, user.doctorProfile?.id);
  if (links > 0 && !force) {
    throw new HttpError(409, 'Есть связанные медицинские данные. Подтвердите удаление вместе с ними.');
  }
  const doctorId = user.doctorProfile?.id;
  await prisma.$transaction(async (tx) => {
    await tx.testResult.deleteMany({
      where: {
        OR: [
          { patientId: id },
          ...(doctorId ? [{ record: { doctorId } }] : []),
        ],
      },
    });
    await tx.medicalRecord.deleteMany({
      where: doctorId ? { OR: [{ patientId: id }, { doctorId }] } : { patientId: id },
    });
    await tx.appointment.deleteMany({
      where: doctorId ? { OR: [{ patientId: id }, { doctorId }] } : { patientId: id },
    });
    await tx.notification.deleteMany({ where: { userId: id } });
    await tx.refreshToken.deleteMany({ where: { userId: id } });
    if (doctorId) await tx.doctor.delete({ where: { id: doctorId } });
    await tx.user.delete({ where: { id } });
  });
}

export async function listDoctors(query: { page: number; limit: number; search: string }) {
  const where: Prisma.DoctorWhereInput = query.search
    ? {
        OR: [
          { specialization: { contains: query.search, mode: 'insensitive' } },
          { cabinet: { contains: query.search, mode: 'insensitive' } },
          { user: { fullName: { contains: query.search, mode: 'insensitive' } } },
          { user: { email: { contains: query.search, mode: 'insensitive' } } },
        ],
      }
    : {};
  const [total, rows] = await prisma.$transaction([
    prisma.doctor.count({ where }),
    prisma.doctor.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      ...paging(query.page, query.limit),
      select: {
        id: true,
        specialization: true,
        cabinet: true,
        bio: true,
        createdAt: true,
        user: { select: userPublicSelect },
      },
    }),
  ]);
  return {
    items: rows.map((row) => ({
      id: row.id,
      specialization: row.specialization,
      cabinet: row.cabinet,
      bio: row.bio,
      createdAt: row.createdAt,
      user: row.user,
    })),
    total,
    page: query.page,
    limit: query.limit,
  };
}

export async function createDoctor(input: {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  specialization: string;
  cabinet: string;
  bio: string;
}) {
  return prisma.user.create({
    data: {
      email: input.email.toLowerCase(),
      fullName: sanitizePlain(input.fullName),
      phone: cleanPhone(input.phone),
      passwordHash: await hashPassword(input.password),
      role: 'doctor',
      doctorProfile: {
        create: {
          specialization: sanitizePlain(input.specialization),
          cabinet: sanitizePlain(input.cabinet),
          bio: sanitizePlain(input.bio, true),
        },
      },
    },
    select: { id: true, email: true, fullName: true, doctorProfile: { select: { id: true } } },
  });
}

export async function updateDoctor(
  id: string,
  input: {
    fullName: string;
    email: string;
    phone?: string;
    password?: string;
    specialization: string;
    cabinet: string;
    bio: string;
  },
) {
  const doctor = await prisma.doctor.findUnique({ where: { id }, select: { userId: true } });
  if (!doctor) throw new HttpError(404, 'Врач не найден');
  const email = input.email.toLowerCase();
  const duplicate = await prisma.user.findFirst({ where: { email, NOT: { id: doctor.userId } }, select: { id: true } });
  if (duplicate) throw new HttpError(409, 'Email уже используется', null, { email: 'Email уже используется' });
  await prisma.user.update({
    where: { id: doctor.userId },
    data: {
      fullName: sanitizePlain(input.fullName),
      email,
      phone: cleanPhone(input.phone),
      ...(input.password ? { passwordHash: await hashPassword(input.password) } : {}),
    },
  });
  const updated = await prisma.doctor.update({
    where: { id },
    data: {
      specialization: sanitizePlain(input.specialization),
      cabinet: sanitizePlain(input.cabinet),
      bio: sanitizePlain(input.bio, true),
    },
    select: { id: true, specialization: true, cabinet: true, bio: true },
  });
  if (input.password) await revokeAllForUser(doctor.userId);
  return updated;
}

export async function deleteDoctor(id: string, force: boolean) {
  const doctor = await prisma.doctor.findUnique({ where: { id }, select: { userId: true } });
  if (!doctor) throw new HttpError(404, 'Врач не найден');
  return deleteUser(doctor.userId, force);
}

const appointmentStatuses = new Set(['pending', 'confirmed', 'completed', 'cancelled']);

export async function listAppointments(query: { page: number; limit: number; search: string; status: string }) {
  if (query.status && !appointmentStatuses.has(query.status)) {
    throw new HttpError(400, 'Некорректный статус записи');
  }
  const where: Prisma.AppointmentWhereInput = {
    ...(query.status ? { status: query.status as AppointmentStatus } : {}),
    ...(query.search
      ? {
          OR: [
            { patient: { fullName: { contains: query.search, mode: 'insensitive' } } },
            { doctor: { user: { fullName: { contains: query.search, mode: 'insensitive' } } } },
            { notes: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
  const [total, rows] = await prisma.$transaction([
    prisma.appointment.count({ where }),
    prisma.appointment.findMany({
      where,
      include: appointmentInclude,
      orderBy: { scheduledAt: 'desc' },
      ...paging(query.page, query.limit),
    }),
  ]);
  return { items: rows.map(mapAppointment), total, page: query.page, limit: query.limit };
}

async function assertSlotFree(doctorId: string, scheduledAt: Date, ignoreId?: string) {
  const clash = await prisma.appointment.findFirst({
    where: {
      doctorId,
      scheduledAt,
      status: { in: ['pending', 'confirmed'] },
      ...(ignoreId ? { NOT: { id: ignoreId } } : {}),
    },
    select: { id: true },
  });
  if (clash) throw new HttpError(409, 'У врача уже есть запись на это время', null, { scheduledAt: 'Время занято' });
}

export async function createAppointment(input: {
  patientId: string;
  doctorId: string;
  scheduledAt: string;
  status: AppointmentStatus;
  notes: string;
}) {
  await requirePatient(input.patientId);
  const doctor = await requireDoctor(input.doctorId);
  const scheduledAt = parseWhen(input.scheduledAt, 'scheduledAt');
  if (input.status === 'pending' || input.status === 'confirmed') {
    await assertSlotFree(input.doctorId, scheduledAt);
  }
  const created = await prisma.appointment.create({
    data: {
      patientId: input.patientId,
      doctorId: input.doctorId,
      scheduledAt,
      status: input.status,
      notes: sanitizePlain(input.notes, true),
    },
    include: appointmentInclude,
  });
  await notify(input.patientId, 'Новая запись', `Администратор создал запись к врачу ${doctor.user.fullName}.`);
  return mapAppointment(created);
}

export async function updateAppointment(
  id: string,
  input: {
    patientId: string;
    doctorId: string;
    scheduledAt: string;
    status: AppointmentStatus;
    notes: string;
  },
) {
  const existing = await prisma.appointment.findUnique({ where: { id }, select: { id: true, patientId: true } });
  if (!existing) throw new HttpError(404, 'Запись не найдена');
  await requirePatient(input.patientId);
  const doctor = await requireDoctor(input.doctorId);
  const scheduledAt = parseWhen(input.scheduledAt, 'scheduledAt');
  if (input.status === 'pending' || input.status === 'confirmed') {
    await assertSlotFree(input.doctorId, scheduledAt, id);
  }
  const updated = await prisma.appointment.update({
    where: { id },
    data: {
      patientId: input.patientId,
      doctorId: input.doctorId,
      scheduledAt,
      status: input.status,
      notes: sanitizePlain(input.notes, true),
    },
    include: appointmentInclude,
  });
  await notify(input.patientId, 'Запись изменена', `Статус приёма у врача ${doctor.user.fullName} обновлён администратором.`);
  return mapAppointment(updated);
}

export async function deleteAppointment(id: string) {
  const existing = await prisma.appointment.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new HttpError(404, 'Запись не найдена');
  await prisma.medicalRecord.updateMany({ where: { appointmentId: id }, data: { appointmentId: null } });
  await prisma.appointment.delete({ where: { id } });
}

const recordSelect = {
  id: true,
  diagnosis: true,
  prescription: true,
  recordDate: true,
  attachmentsUrl: true,
  createdAt: true,
  patient: { select: { id: true, fullName: true, email: true } },
  doctor: { select: { id: true, specialization: true, user: { select: { fullName: true } } } },
  appointment: { select: { id: true, scheduledAt: true, status: true } },
} as const;

function mapRecord(row: {
  id: string;
  diagnosis: string;
  prescription: string;
  recordDate: Date;
  attachmentsUrl: string | null;
  createdAt: Date;
  patient: { id: string; fullName: string; email: string };
  doctor: { id: string; specialization: string; user: { fullName: string } };
  appointment: { id: string; scheduledAt: Date; status: AppointmentStatus } | null;
}) {
  return {
    id: row.id,
    diagnosis: row.diagnosis,
    prescription: row.prescription,
    recordDate: row.recordDate,
    attachmentsUrl: row.attachmentsUrl,
    createdAt: row.createdAt,
    patient: row.patient,
    appointment: row.appointment,
    doctor: {
      id: row.doctor.id,
      fullName: row.doctor.user.fullName,
      specialization: row.doctor.specialization,
    },
  };
}

export async function listRecords(query: { page: number; limit: number; search: string }) {
  const where: Prisma.MedicalRecordWhereInput = query.search
    ? {
        OR: [
          { diagnosis: { contains: query.search, mode: 'insensitive' } },
          { patient: { fullName: { contains: query.search, mode: 'insensitive' } } },
          { doctor: { user: { fullName: { contains: query.search, mode: 'insensitive' } } } },
        ],
      }
    : {};
  const [total, rows] = await prisma.$transaction([
    prisma.medicalRecord.count({ where }),
    prisma.medicalRecord.findMany({
      where,
      select: recordSelect,
      orderBy: { recordDate: 'desc' },
      ...paging(query.page, query.limit),
    }),
  ]);
  return { items: rows.map(mapRecord), total, page: query.page, limit: query.limit };
}

async function resolveAppointment(appointmentId: string | undefined, patientId: string, doctorId: string, currentId?: string) {
  if (!appointmentId) return null;
  const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId } });
  if (!appointment || appointment.patientId !== patientId || appointment.doctorId !== doctorId) {
    throw new HttpError(400, 'Приём не совпадает с пациентом и врачом', null, {
      appointmentId: 'Выберите приём этого пациента у этого врача',
    });
  }
  const taken = await prisma.medicalRecord.findFirst({
    where: { appointmentId, ...(currentId ? { NOT: { id: currentId } } : {}) },
    select: { id: true },
  });
  if (taken) throw new HttpError(409, 'К этому приёму уже привязана медкарта', null, { appointmentId: 'Карта уже существует' });
  return appointment.id;
}

export async function createRecord(input: {
  patientId: string;
  doctorId: string;
  appointmentId?: string;
  diagnosis: string;
  prescription: string;
  recordDate: string;
  attachmentsUrl?: string | null;
}) {
  const patient = await requirePatient(input.patientId);
  await requireDoctor(input.doctorId);
  const appointmentId = await resolveAppointment(input.appointmentId, input.patientId, input.doctorId);
  const record = await prisma.medicalRecord.create({
    data: {
      patientId: input.patientId,
      doctorId: input.doctorId,
      appointmentId,
      diagnosis: sanitizePlain(input.diagnosis, true),
      prescription: sanitizePlain(input.prescription, true),
      recordDate: parseWhen(input.recordDate, 'recordDate'),
      attachmentsUrl: sanitizeUrl(input.attachmentsUrl),
    },
    select: recordSelect,
  });
  await notify(patient.id, 'Новая запись в медкарте', record.diagnosis);
  return mapRecord(record);
}

export async function updateRecord(
  id: string,
  input: {
    patientId: string;
    doctorId: string;
    appointmentId?: string;
    diagnosis: string;
    prescription: string;
    recordDate: string;
    attachmentsUrl?: string | null;
  },
) {
  const existing = await prisma.medicalRecord.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new HttpError(404, 'Медкарта не найдена');
  await requirePatient(input.patientId);
  await requireDoctor(input.doctorId);
  const appointmentId = await resolveAppointment(input.appointmentId, input.patientId, input.doctorId, id);
  const record = await prisma.medicalRecord.update({
    where: { id },
    data: {
      patientId: input.patientId,
      doctorId: input.doctorId,
      appointmentId,
      diagnosis: sanitizePlain(input.diagnosis, true),
      prescription: sanitizePlain(input.prescription, true),
      recordDate: parseWhen(input.recordDate, 'recordDate'),
      attachmentsUrl: sanitizeUrl(input.attachmentsUrl),
    },
    select: recordSelect,
  });
  return mapRecord(record);
}

export async function deleteRecord(id: string) {
  const existing = await prisma.medicalRecord.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new HttpError(404, 'Медкарта не найдена');
  await prisma.testResult.updateMany({ where: { recordId: id }, data: { recordId: null } });
  await prisma.medicalRecord.delete({ where: { id } });
}

export async function listResults(query: { page: number; limit: number; search: string; status: string }) {
  if (query.status && query.status !== 'ready' && query.status !== 'processing') {
    throw new HttpError(400, 'Некорректный статус анализа');
  }
  const where: Prisma.TestResultWhereInput = {
    ...(query.status ? { status: query.status as TestStatus } : {}),
    ...(query.search
      ? {
          OR: [
            { testName: { contains: query.search, mode: 'insensitive' } },
            { patient: { fullName: { contains: query.search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };
  const [total, items] = await prisma.$transaction([
    prisma.testResult.count({ where }),
    prisma.testResult.findMany({
      where,
      orderBy: { resultDate: 'desc' },
      ...paging(query.page, query.limit),
      select: {
        id: true,
        testName: true,
        resultValue: true,
        referenceRange: true,
        resultDate: true,
        status: true,
        patient: { select: { id: true, fullName: true } },
        record: { select: { id: true, diagnosis: true } },
      },
    }),
  ]);
  return { items, total, page: query.page, limit: query.limit };
}

export async function createResult(input: {
  patientId: string;
  recordId?: string;
  testName: string;
  resultValue: string;
  referenceRange: string;
  resultDate: string;
  status: TestStatus;
}) {
  await requirePatient(input.patientId);
  if (input.recordId) {
    const record = await prisma.medicalRecord.findFirst({
      where: { id: input.recordId, patientId: input.patientId },
      select: { id: true },
    });
    if (!record) throw new HttpError(400, 'Медкарта не найдена', null, { recordId: 'Карта не принадлежит пациенту' });
  }
  const result = await prisma.testResult.create({
    data: {
      patientId: input.patientId,
      recordId: input.recordId || null,
      testName: sanitizePlain(input.testName),
      resultValue: sanitizePlain(input.resultValue),
      referenceRange: sanitizePlain(input.referenceRange),
      resultDate: parseWhen(input.resultDate, 'resultDate'),
      status: input.status,
    },
  });
  if (result.status === 'ready') {
    await notify(result.patientId, 'Результат анализа готов', `${result.testName}: ${result.resultValue}`);
  }
  return result;
}

export async function updateResult(
  id: string,
  input: {
    patientId: string;
    recordId?: string;
    testName: string;
    resultValue: string;
    referenceRange: string;
    resultDate: string;
    status: TestStatus;
  },
) {
  const existing = await prisma.testResult.findUnique({ where: { id }, select: { id: true, status: true } });
  if (!existing) throw new HttpError(404, 'Результат не найден');
  await requirePatient(input.patientId);
  if (input.recordId) {
    const record = await prisma.medicalRecord.findFirst({
      where: { id: input.recordId, patientId: input.patientId },
      select: { id: true },
    });
    if (!record) throw new HttpError(400, 'Медкарта не найдена', null, { recordId: 'Карта не принадлежит пациенту' });
  }
  const result = await prisma.testResult.update({
    where: { id },
    data: {
      patientId: input.patientId,
      recordId: input.recordId || null,
      testName: sanitizePlain(input.testName),
      resultValue: sanitizePlain(input.resultValue),
      referenceRange: sanitizePlain(input.referenceRange),
      resultDate: parseWhen(input.resultDate, 'resultDate'),
      status: input.status,
    },
  });
  if (existing.status !== 'ready' && result.status === 'ready') {
    await notify(result.patientId, 'Результат анализа готов', `${result.testName}: ${result.resultValue}`);
  }
  return result;
}

export async function deleteResult(id: string) {
  const existing = await prisma.testResult.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new HttpError(404, 'Результат не найден');
  await prisma.testResult.delete({ where: { id } });
}

export async function listNotifications(query: { page: number; limit: number; search: string }) {
  const where: Prisma.NotificationWhereInput = query.search
    ? {
        OR: [
          { title: { contains: query.search, mode: 'insensitive' } },
          { body: { contains: query.search, mode: 'insensitive' } },
          { user: { fullName: { contains: query.search, mode: 'insensitive' } } },
        ],
      }
    : {};
  const [total, items] = await prisma.$transaction([
    prisma.notification.count({ where }),
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      ...paging(query.page, query.limit),
      select: {
        id: true,
        title: true,
        body: true,
        isRead: true,
        createdAt: true,
        user: { select: { id: true, fullName: true, email: true, role: true } },
      },
    }),
  ]);
  return { items, total, page: query.page, limit: query.limit };
}

export async function createNotification(input: { userId: string; title: string; body: string }) {
  const user = await prisma.user.findUnique({ where: { id: input.userId }, select: { id: true } });
  if (!user) throw new HttpError(404, 'Получатель не найден', null, { userId: 'Пользователь не найден' });
  return notify(input.userId, input.title, input.body);
}

export async function broadcast(input: { audience: 'all' | 'patients' | 'doctors' | 'user'; userId?: string; title: string; body: string }) {
  let ids: string[] = [];
  if (input.audience === 'user') {
    if (!input.userId) throw new HttpError(400, 'Выберите получателя', null, { userId: 'Выберите получателя' });
    const user = await prisma.user.findUnique({ where: { id: input.userId }, select: { id: true } });
    if (!user) throw new HttpError(404, 'Получатель не найден');
    ids = [user.id];
  } else {
    const role = input.audience === 'patients' ? 'patient' : input.audience === 'doctors' ? 'doctor' : undefined;
    const users = await prisma.user.findMany({
      where: role ? { role } : {},
      select: { id: true },
    });
    ids = users.map((user) => user.id);
  }
  if (!ids.length) throw new HttpError(400, 'Нет получателей для рассылки');
  const title = sanitizePlain(input.title);
  const body = sanitizePlain(input.body, true);
  await prisma.notification.createMany({
    data: ids.map((userId) => ({ userId, title, body })),
  });
  return { sent: ids.length };
}

export async function deleteNotification(id: string) {
  const existing = await prisma.notification.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new HttpError(404, 'Уведомление не найдено');
  await prisma.notification.delete({ where: { id } });
}
