import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { adminApi } from '../../api/endpoints';
import { Card, PageHeader, Skeleton } from '../../components/ui/Card';
import { appointmentStatusLabel } from '../../utils/labels';
import type { AppointmentStatus } from '../../types';

interface Stats {
  patients: number;
  doctors: number;
  appointments: number;
  pendingAppointments: number;
  readyResults: number;
  processingResults: number;
  appointmentsByStatus: Array<{ status: AppointmentStatus; count: number }>;
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .stats()
      .then((response) => setStats(response.data))
      .catch((reason) => setError(getErrorMessage(reason)));
  }, []);

  return (
    <div>
      <PageHeader title="Панель клиники" subtitle="Пациенты, записи и готовые результаты." />
      {error ? <p role="alert" className="text-rose-700">{error}</p> : null}
      {!stats ? <Skeleton className="h-40" /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[
              ['Пациенты', stats.patients],
              ['Врачи', stats.doctors],
              ['Все записи', stats.appointments],
              ['Ожидают подтверждения', stats.pendingAppointments],
              ['Готовые анализы', stats.readyResults],
              ['Анализы в работе', stats.processingResults],
            ].map(([label, value]) => (
              <Card key={String(label)}>
                <p className="text-sm text-slate-600">{label}</p>
                <p className="mt-2 text-3xl font-semibold text-emerald-800">{value}</p>
              </Card>
            ))}
          </div>
          <Card className="mt-4">
            <h2 className="font-semibold">Записи по статусам</h2>
            <ul className="mt-3 space-y-2">
              {stats.appointmentsByStatus.map((row) => (
                <li key={row.status} className="flex items-center justify-between text-sm">
                  <span>{appointmentStatusLabel[row.status]}</span>
                  <span className="font-medium">{row.count}</span>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
