import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../../api/client';
import { patientApi } from '../../api/endpoints';
import { Badge, Card, EmptyState, PageHeader, Skeleton } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import type { Appointment, NotificationItem, TestResult } from '../../types';
import { formatDateTime } from '../../utils/datetime';
import { appointmentStatusLabel, testStatusLabel } from '../../utils/labels';

interface DashboardData {
  nextAppointment: Appointment | null;
  recentResults: TestResult[];
  unreadNotifications: NotificationItem[];
  unreadCount: number;
}

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    patientApi
      .dashboard()
      .then((response) => setData(response.data))
      .catch((reason) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Skeleton className="h-44" />
        <Skeleton className="h-44" />
        <Skeleton className="h-44" />
      </div>
    );
  }
  if (error || !data) return <EmptyState title="Не удалось загрузить сводку" text={error || 'Попробуйте обновить страницу'} />;

  return (
    <div>
      <PageHeader title={`Здравствуйте, ${user?.fullName ?? ''}`} subtitle="Ближайшая запись, свежие анализы и непрочитанные сообщения клиники." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card>
          <h2 className="text-lg font-semibold text-sky-950">Ближайшая запись</h2>
          {data.nextAppointment ? (
            <div className="mt-3 space-y-2">
              <p className="font-medium">{data.nextAppointment.doctor.fullName}</p>
              <p className="text-sm text-slate-600">{data.nextAppointment.doctor.specialization}, каб. {data.nextAppointment.doctor.cabinet}</p>
              <p className="text-sm">{formatDateTime(data.nextAppointment.scheduledAt)}</p>
              <Badge tone={data.nextAppointment.status === 'confirmed' ? 'green' : 'amber'}>{appointmentStatusLabel[data.nextAppointment.status]}</Badge>
              <Link className="mt-3 inline-flex text-sm font-medium text-emerald-700" to="/appointments">Все записи</Link>
            </div>
          ) : (
            <div className="mt-3">
              <p className="text-sm text-slate-600">Будущих записей нет.</p>
              <Link className="mt-3 inline-flex text-sm font-medium text-emerald-700" to="/appointments">Записаться к врачу</Link>
            </div>
          )}
        </Card>
        <Card>
          <h2 className="text-lg font-semibold text-sky-950">Последние анализы</h2>
          {data.recentResults.length ? (
            <ul className="mt-3 space-y-3">
              {data.recentResults.map((result) => (
                <li key={result.id}>
                  <p className="font-medium">{result.testName}</p>
                  <p className="text-sm text-slate-600">{result.resultValue} · {testStatusLabel[result.status]}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-600">Результатов пока нет.</p>
          )}
          <Link className="mt-3 inline-flex text-sm font-medium text-emerald-700" to="/test-results">Открыть анализы</Link>
        </Card>
        <Card>
          <h2 className="text-lg font-semibold text-sky-950">Непрочитанные · {data.unreadCount}</h2>
          {data.unreadNotifications.length ? (
            <ul className="mt-3 space-y-3">
              {data.unreadNotifications.map((item) => (
                <li key={item.id}>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-sm text-slate-600">{item.body}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-600">Новых уведомлений нет.</p>
          )}
          <Link className="mt-3 inline-flex text-sm font-medium text-emerald-700" to="/notifications">Все уведомления</Link>
        </Card>
      </div>
    </div>
  );
}
