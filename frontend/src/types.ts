export type Role = 'patient' | 'admin' | 'doctor';
export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type TestStatus = 'ready' | 'processing';

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
  createdAt?: string;
  updatedAt?: string;
  doctorProfile?: { id: string; specialization: string; cabinet: string } | null;
}

export interface DoctorCard {
  id: string;
  fullName: string;
  specialization: string;
  cabinet: string;
  bio?: string;
  email?: string;
}

export interface Appointment {
  id: string;
  scheduledAt: string;
  status: AppointmentStatus;
  notes: string;
  createdAt?: string;
  patient?: { id: string; fullName: string; email: string; phone?: string | null };
  doctor: DoctorCard;
}

export interface MedicalRecord {
  id: string;
  diagnosis: string;
  prescription: string;
  recordDate: string;
  attachmentsUrl: string | null;
  doctor: DoctorCard;
  patient?: { id: string; fullName: string; email: string };
  appointment: { id: string; scheduledAt: string; status: AppointmentStatus } | null;
}

export interface TestResult {
  id: string;
  testName: string;
  resultValue: string;
  referenceRange: string;
  resultDate: string;
  status: TestStatus;
  patient?: { id: string; fullName: string };
  record?: { id: string; diagnosis: string } | null;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  user?: { id: string; fullName: string; email: string; role: Role };
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface Slot {
  time: string;
  scheduledAt: string;
  available: boolean;
}
