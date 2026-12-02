import type { Prisma } from '@prisma/client';

export const userPublicSelect = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export const appointmentInclude = {
  doctor: {
    select: {
      id: true,
      specialization: true,
      cabinet: true,
      user: { select: { fullName: true, email: true } },
    },
  },
  patient: {
    select: { id: true, fullName: true, email: true, phone: true },
  },
} satisfies Prisma.AppointmentInclude;

export function mapAppointment(row: {
  id: string;
  scheduledAt: Date;
  status: string;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
  patient: { id: string; fullName: string; email: string; phone: string | null };
  doctor: {
    id: string;
    specialization: string;
    cabinet: string;
    user: { fullName: string; email: string };
  };
}) {
  return {
    id: row.id,
    scheduledAt: row.scheduledAt,
    status: row.status,
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    patient: row.patient,
    doctor: {
      id: row.doctor.id,
      fullName: row.doctor.user.fullName,
      email: row.doctor.user.email,
      specialization: row.doctor.specialization,
      cabinet: row.doctor.cabinet,
    },
  };
}
