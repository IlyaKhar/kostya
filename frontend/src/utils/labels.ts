import type { AppointmentStatus, Role, TestStatus } from '../types';

export const roleLabel: Record<Role, string> = {
  patient: 'Пациент',
  admin: 'Администратор',
  doctor: 'Врач',
};

export const appointmentStatusLabel: Record<AppointmentStatus, string> = {
  pending: 'Ожидает',
  confirmed: 'Подтверждена',
  completed: 'Завершена',
  cancelled: 'Отменена',
};

export const testStatusLabel: Record<TestStatus, string> = {
  ready: 'Готов',
  processing: 'В работе',
};

export function homePath(role: Role) {
  if (role === 'admin') return '/admin';
  if (role === 'doctor') return '/doctor';
  return '/dashboard';
}
