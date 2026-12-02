import { z } from 'zod';

const empty = z.object({}).optional();

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/, 'Телефон в формате +7 (999) 123-45-67');

export const passwordSchema = z
  .string()
  .min(8, 'Пароль должен содержать минимум 8 символов')
  .regex(/[A-Za-zА-Яа-яЁё]/, 'В пароле нужна хотя бы одна буква')
  .regex(/\d/, 'В пароле нужна хотя бы одна цифра');

export const registerSchema = z.object({
  body: z
    .object({
      fullName: z.string().trim().min(2, 'Укажите ФИО').max(120, 'Слишком длинное ФИО'),
      email: z.string().trim().email('Некорректный email').max(254),
      phone: phoneSchema,
      password: passwordSchema,
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: 'Пароли не совпадают',
      path: ['confirmPassword'],
    }),
  query: empty,
  params: empty,
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string({ required_error: 'Введите email' }).trim().min(1, 'Введите email').email('Некорректный email'),
    password: z.string({ required_error: 'Введите пароль' }).min(1, 'Введите пароль'),
  }),
  query: empty,
  params: empty,
});

export const refreshSchema = z.object({
  body: z
    .object({
      refreshToken: z.string().min(10).optional(),
    })
    .optional(),
  query: empty,
  params: empty,
});

export const profileSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(2, 'Укажите ФИО').max(120),
    phone: phoneSchema,
  }),
  query: empty,
  params: empty,
});

export const passwordChangeSchema = z.object({
  body: z
    .object({
      currentPassword: z.string().min(1, 'Введите текущий пароль'),
      newPassword: passwordSchema,
      confirmPassword: z.string(),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: 'Пароли не совпадают',
      path: ['confirmPassword'],
    }),
  query: empty,
  params: empty,
});

const pageQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
};

export const listQuerySchema = z.object({
  body: empty,
  params: empty,
  query: z.object({
    ...pageQuery,
    scope: z.enum(['upcoming', 'past', 'all']).default('all'),
    status: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.enum(['pending', 'confirmed', 'completed', 'cancelled']).optional(),
    ),
  }),
});

export const createAppointmentSchema = z.object({
  body: z.object({
    doctorId: z.string().uuid('Выберите врача'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Выберите дату'),
    scheduledAt: z.string().min(10, 'Выберите время'),
    notes: z.string().max(1000, 'Комментарий не длиннее 1000 символов').optional().default(''),
  }),
  query: empty,
  params: empty,
});

export const idParamSchema = z.object({
  body: empty,
  query: empty,
  params: z.object({ id: z.string().uuid('Некорректный идентификатор') }),
});

export const slotsSchema = z.object({
  body: empty,
  params: z.object({ id: z.string().uuid('Некорректный идентификатор') }),
  query: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Формат даты: ГГГГ-ММ-ДД'),
  }),
});

export const recordsQuerySchema = z.object({
  body: empty,
  params: empty,
  query: z.object({
    ...pageQuery,
    doctorId: z.preprocess((value) => (value === '' ? undefined : value), z.string().uuid().optional()),
    from: z.preprocess((value) => (value === '' ? undefined : value), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
    to: z.preprocess((value) => (value === '' ? undefined : value), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
  }),
});

export const resultsQuerySchema = z.object({
  body: empty,
  params: empty,
  query: z.object({
    ...pageQuery,
    status: z.preprocess((value) => (value === '' ? undefined : value), z.enum(['ready', 'processing']).optional()),
    from: z.preprocess((value) => (value === '' ? undefined : value), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
    to: z.preprocess((value) => (value === '' ? undefined : value), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
  }),
});

export const notificationsQuerySchema = z.object({
  body: empty,
  params: empty,
  query: z.object({
    ...pageQuery,
    unread: z.preprocess((value) => (value === '' ? undefined : value), z.enum(['true', 'false']).optional()),
  }),
});
