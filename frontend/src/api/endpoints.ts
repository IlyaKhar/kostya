import { api } from './client';
import type { Appointment, MedicalRecord, NotificationItem, Page, TestResult, User } from '../types';

export const authApi = {
  login: (body: { email: string; password: string }) => api.post<{ user: User; accessToken: string }>('/auth/login', body),
  register: (body: { fullName: string; email: string; phone: string; password: string; confirmPassword: string }) =>
    api.post<{ user: User; accessToken: string }>('/auth/register', body),
  logout: () => api.post('/auth/logout'),
  me: () => api.get<{ user: User }>('/auth/me'),
  refresh: () => api.post<{ user: User; accessToken: string }>('/auth/refresh'),
};

export const patientApi = {
  dashboard: () => api.get('/dashboard'),
  updateProfile: (body: { fullName: string; phone: string }) => api.patch<{ user: User }>('/profile', body),
  changePassword: (body: { currentPassword: string; newPassword: string; confirmPassword: string }) =>
    api.post<{ user: User; accessToken: string }>('/profile/password', body),
  doctors: () => api.get<{ items: Array<{ id: string; fullName: string; specialization: string; cabinet: string; bio: string }> }>('/doctors'),
  slots: (id: string, date: string) => api.get(`/doctors/${id}/slots`, { params: { date } }),
  appointments: (params: Record<string, string | number | undefined>) => api.get<Page<Appointment>>('/appointments', { params }),
  createAppointment: (body: { doctorId: string; date: string; scheduledAt: string; notes?: string }) => api.post<Appointment>('/appointments', body),
  cancelAppointment: (id: string) => api.post<Appointment>(`/appointments/${id}/cancel`),
  records: (params: Record<string, string | number | undefined>) => api.get<Page<MedicalRecord>>('/records', { params }),
  results: (params: Record<string, string | number | undefined>) => api.get<Page<TestResult>>('/results', { params }),
  notifications: (params: Record<string, string | number | undefined>) =>
    api.get<Page<NotificationItem> & { unreadCount: number }>('/notifications', { params }),
  unreadCount: () => api.get<{ count: number }>('/notifications/unread-count'),
  markRead: (id: string) => api.post(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
};

export const doctorApi = {
  appointments: () => api.get<Page<Appointment>>('/doctor/appointments', { params: { limit: 50 } }),
  status: (id: string, status: string) => api.patch(`/doctor/appointments/${id}/status`, { status }),
  record: (body: { appointmentId: string; diagnosis: string; prescription: string; attachmentsUrl?: string }) =>
    api.post('/doctor/records', body),
  result: (body: Record<string, string>) => api.post('/doctor/results', body),
};

export const adminApi = {
  stats: () => api.get('/admin/stats'),
  lookups: () => api.get('/admin/lookups'),
  users: (params: Record<string, string | number | undefined>) => api.get<Page<User>>('/admin/users', { params }),
  saveUser: (id: string | null, body: Record<string, string>) =>
    id ? api.patch(`/admin/users/${id}`, body) : api.post('/admin/users', body),
  deleteUser: (id: string, force = false) => api.delete(`/admin/users/${id}`, { params: { force: force ? 'true' : 'false' } }),
  doctors: (params: Record<string, string | number | undefined>) => api.get('/admin/doctors', { params }),
  saveDoctor: (id: string | null, body: Record<string, string>) =>
    id ? api.patch(`/admin/doctors/${id}`, body) : api.post('/admin/doctors', body),
  deleteDoctor: (id: string, force = false) => api.delete(`/admin/doctors/${id}`, { params: { force: force ? 'true' : 'false' } }),
  appointments: (params: Record<string, string | number | undefined>) => api.get<Page<Appointment>>('/admin/appointments', { params }),
  saveAppointment: (id: string | null, body: Record<string, string>) =>
    id ? api.patch(`/admin/appointments/${id}`, body) : api.post('/admin/appointments', body),
  deleteAppointment: (id: string) => api.delete(`/admin/appointments/${id}`),
  records: (params: Record<string, string | number | undefined>) => api.get<Page<MedicalRecord>>('/admin/records', { params }),
  saveRecord: (id: string | null, body: Record<string, string>) =>
    id ? api.patch(`/admin/records/${id}`, body) : api.post('/admin/records', body),
  deleteRecord: (id: string) => api.delete(`/admin/records/${id}`),
  results: (params: Record<string, string | number | undefined>) => api.get<Page<TestResult>>('/admin/results', { params }),
  saveResult: (id: string | null, body: Record<string, string>) =>
    id ? api.patch(`/admin/results/${id}`, body) : api.post('/admin/results', body),
  deleteResult: (id: string) => api.delete(`/admin/results/${id}`),
  notifications: (params: Record<string, string | number | undefined>) => api.get<Page<NotificationItem>>('/admin/notifications', { params }),
  createNotification: (body: { userId: string; title: string; body: string }) => api.post('/admin/notifications', body),
  broadcast: (body: { audience: string; userId?: string; title: string; body: string }) => api.post('/admin/notifications/broadcast', body),
  deleteNotification: (id: string) => api.delete(`/admin/notifications/${id}`),
};
