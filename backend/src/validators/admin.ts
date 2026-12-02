import { z } from 'zod';
import { passwordSchema, phoneSchema } from './common';

const empty = z.object({}).optional();
const uuid = z.string().uuid('Некорректный идентификатор');
const optionalText = z.string().max(2000).optional().nullable();

const pageQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().max(120).optional().default(''),
};

export const adminUsersQuery = z.object({
  body: empty,
  params: empty,
  query: z.object({
    ...pageQuery,
    role: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.enum(['patient', 'admin', 'doctor']).optional(),
    ),
  }),
});

export const adminUserCreate = z.object({
  body: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email('Некорректный email').max(254),
    phone: phoneSchema.optional().or(z.literal('')),
    password: passwordSchema,
    role: z.enum(['patient', 'admin', 'doctor']),
    specialization: z.string().trim().max(120).optional(),
    cabinet: z.string().trim().max(40).optional(),
    bio: z.string().max(2000).optional(),
  }),
  query: empty,
  params: empty,
});

export const adminUserUpdate = z.object({
  body: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email('Некорректный email').max(254),
    phone: phoneSchema.optional().or(z.literal('')),
    password: z.union([passwordSchema, z.literal('')]).optional(),
    role: z.enum(['patient', 'admin', 'doctor']),
    specialization: z.string().trim().max(120).optional(),
    cabinet: z.string().trim().max(40).optional(),
    bio: z.string().max(2000).optional(),
  }),
  params: z.object({ id: uuid }),
  query: empty,
});

export const adminDoctorCreate = z.object({
  body: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email('Некорректный email').max(254),
    phone: phoneSchema.optional().or(z.literal('')),
    password: passwordSchema,
    specialization: z.string().trim().min(2, 'Укажите специализацию').max(120),
    cabinet: z.string().trim().min(1, 'Укажите кабинет').max(40),
    bio: z.string().trim().min(2, 'Добавьте краткую биографию').max(2000),
  }),
  query: empty,
  params: empty,
});

export const adminDoctorUpdate = z.object({
  body: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email('Некорректный email').max(254),
    phone: phoneSchema.optional().or(z.literal('')),
    password: z.union([passwordSchema, z.literal('')]).optional(),
    specialization: z.string().trim().min(2).max(120),
    cabinet: z.string().trim().min(1).max(40),
    bio: z.string().trim().min(2).max(2000),
  }),
  params: z.object({ id: uuid }),
  query: empty,
});

export const adminListQuery = z.object({
  body: empty,
  params: empty,
  query: z.object({
    ...pageQuery,
    status: z.string().optional().default(''),
    from: z.string().optional().default(''),
    to: z.string().optional().default(''),
  }),
});

export const adminAppointmentCreate = z.object({
  body: z.object({
    patientId: uuid,
    doctorId: uuid,
    scheduledAt: z.string().min(10, 'Укажите дату и время'),
    status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']).default('pending'),
    notes: z.string().max(1000).optional().default(''),
  }),
  query: empty,
  params: empty,
});

export const adminAppointmentUpdate = z.object({
  body: z.object({
    patientId: uuid,
    doctorId: uuid,
    scheduledAt: z.string().min(10),
    status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']),
    notes: z.string().max(1000).optional().default(''),
  }),
  params: z.object({ id: uuid }),
  query: empty,
});

export const adminRecordBody = z.object({
  patientId: uuid,
  doctorId: uuid,
  appointmentId: z.union([uuid, z.literal('')]).optional(),
  diagnosis: z.string().trim().min(2, 'Укажите диагноз').max(2000),
  prescription: z.string().trim().min(2, 'Укажите назначения').max(2000),
  recordDate: z.string().min(8, 'Укажите дату'),
  attachmentsUrl: optionalText,
});

export const adminRecordCreate = z.object({
  body: adminRecordBody,
  query: empty,
  params: empty,
});

export const adminRecordUpdate = z.object({
  body: adminRecordBody,
  params: z.object({ id: uuid }),
  query: empty,
});

export const adminResultBody = z.object({
  patientId: uuid,
  recordId: z.union([uuid, z.literal('')]).optional(),
  testName: z.string().trim().min(2, 'Укажите название анализа').max(160),
  resultValue: z.string().trim().min(1, 'Укажите результат').max(160),
  referenceRange: z.string().trim().min(1, 'Укажите референс').max(160),
  resultDate: z.string().min(8),
  status: z.enum(['ready', 'processing']),
});

export const adminResultCreate = z.object({ body: adminResultBody, query: empty, params: empty });
export const adminResultUpdate = z.object({
  body: adminResultBody,
  params: z.object({ id: uuid }),
  query: empty,
});

export const adminNotificationCreate = z.object({
  body: z.object({
    userId: uuid,
    title: z.string().trim().min(2).max(140),
    body: z.string().trim().min(2).max(2000),
  }),
  query: empty,
  params: empty,
});

export const adminBroadcast = z.object({
  body: z
    .object({
      audience: z.enum(['all', 'patients', 'doctors', 'user']),
      userId: uuid.optional(),
      title: z.string().trim().min(2, 'Укажите заголовок').max(140),
      body: z.string().trim().min(2, 'Напишите текст уведомления').max(2000),
    })
    .superRefine((data, ctx) => {
      if (data.audience === 'user' && !data.userId) {
        ctx.addIssue({ code: 'custom', path: ['userId'], message: 'Выберите получателя' });
      }
    }),
  query: empty,
  params: empty,
});

export const forceDeleteQuery = z.object({
  body: empty,
  params: z.object({ id: uuid }),
  query: z.object({
    force: z.preprocess((value) => (value === '' ? undefined : value), z.enum(['true', 'false']).optional()),
  }),
});

export const doctorStatusSchema = z.object({
  body: z.object({
    status: z.enum(['confirmed', 'completed', 'cancelled']),
  }),
  params: z.object({ id: uuid }),
  query: empty,
});

export const doctorRecordSchema = z.object({
  body: z.object({
    appointmentId: uuid,
    diagnosis: z.string().trim().min(2).max(2000),
    prescription: z.string().trim().min(2).max(2000),
    attachmentsUrl: optionalText,
  }),
  query: empty,
  params: empty,
});

export const doctorResultSchema = z.object({
  body: z.object({
    patientId: uuid,
    recordId: z.union([uuid, z.literal('')]).optional(),
    testName: z.string().trim().min(2).max(160),
    resultValue: z.string().trim().min(1).max(160),
    referenceRange: z.string().trim().min(1).max(160),
    resultDate: z.string().min(8),
    status: z.enum(['ready', 'processing']),
  }),
  query: empty,
  params: empty,
});
