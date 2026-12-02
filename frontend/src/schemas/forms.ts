import { z } from 'zod';

export const phoneSchema = z
  .string({ required_error: 'Укажите телефон' })
  .trim()
  .regex(/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/, 'Телефон в формате +7 (999) 123-45-67');

export const passwordSchema = z
  .string({ required_error: 'Введите пароль' })
  .min(8, 'Минимум 8 символов')
  .regex(/[A-Za-zА-Яа-яЁё]/, 'Добавьте хотя бы одну букву')
  .regex(/\d/, 'Добавьте хотя бы одну цифру');

export const loginSchema = z.object({
  email: z.string({ required_error: 'Введите email' }).trim().min(1, 'Введите email').email('Введите корректный email'),
  password: z.string({ required_error: 'Введите пароль' }).min(1, 'Введите пароль'),
});

export const registerSchema = z
  .object({
    fullName: z.string({ required_error: 'Укажите ФИО' }).trim().min(2, 'Укажите ФИО').max(120),
    email: z.string({ required_error: 'Введите email' }).trim().min(1, 'Введите email').email('Введите корректный email'),
    phone: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string({ required_error: 'Повторите пароль' }).min(1, 'Повторите пароль'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Пароли не совпадают',
    path: ['confirmPassword'],
  });

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Укажите ФИО').max(120),
  phone: phoneSchema,
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, 'Введите текущий пароль'),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Пароли не совпадают',
    path: ['confirmPassword'],
  });

export const appointmentSchema = z.object({
  doctorId: z.string().min(1, 'Выберите врача'),
  date: z.string().min(1, 'Выберите дату'),
  scheduledAt: z.string().min(1, 'Выберите время'),
  notes: z.string().max(1000, 'Не длиннее 1000 символов').optional(),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
export type PasswordValues = z.infer<typeof passwordChangeSchema>;
export type AppointmentValues = z.infer<typeof appointmentSchema>;
