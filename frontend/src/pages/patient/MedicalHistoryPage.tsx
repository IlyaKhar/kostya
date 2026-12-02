import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { patientApi } from '../../api/endpoints';
import { Card, EmptyState, PageHeader, Pagination, Skeleton } from '../../components/ui/Card';
import type { DoctorCard, MedicalRecord } from '../../types';
import { formatDate, formatDateTime } from '../../utils/datetime';

export function MedicalHistoryPage() {
  const [items, setItems] = useState<MedicalRecord[]>([]);
  const [doctors, setDoctors] = useState<DoctorCard[]>([]);
  const [doctorId, setDoctorId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    patientApi.doctors().then((response) => setDoctors(response.data.items)).catch(() => setDoctors([]));
  }, []);

  useEffect(() => {
    setLoading(true);
    patientApi
      .records({ page, doctorId: doctorId || undefined, from: from || undefined, to: to || undefined })
      .then((response) => {
        setItems(response.data.items);
        setTotal(response.data.total);
        setLimit(response.data.limit);
        setError('');
      })
      .catch((reason) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
  }, [page, doctorId, from, to]);

  return (
    <div>
      <PageHeader title="История болезней" subtitle="Диагнозы, назначения и связанные приёмы." />
      <div className="mb-4 grid gap-3 md:grid-cols-3">
        <label className="text-sm">Врач
          <select className="mt-1 min-h-11 w-full rounded-xl border border-sky-200 px-3" value={doctorId} onChange={(event) => { setPage(1); setDoctorId(event.target.value); }}>
            <option value="">Все врачи</option>
            {doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.fullName}</option>)}
          </select>
        </label>
        <label className="text-sm">С даты
          <input className="mt-1 min-h-11 w-full rounded-xl border border-sky-200 px-3" type="date" value={from} onChange={(event) => { setPage(1); setFrom(event.target.value); }} />
        </label>
        <label className="text-sm">По дату
          <input className="mt-1 min-h-11 w-full rounded-xl border border-sky-200 px-3" type="date" value={to} onChange={(event) => { setPage(1); setTo(event.target.value); }} />
        </label>
      </div>
      {loading ? <Skeleton className="h-48" /> : null}
      {!loading && error ? <EmptyState title="Ошибка загрузки" text={error} /> : null}
      {!loading && !error && items.length === 0 ? <EmptyState title="Записей в карте нет" text="Когда врач заполнит приём, диагноз появится здесь." /> : null}
      <div className="grid gap-3">
        {items.map((item) => (
          <Card key={item.id}>
            <p className="text-sm text-slate-500">{formatDate(item.recordDate)}</p>
            <h2 className="mt-1 text-lg font-semibold text-sky-950">{item.diagnosis}</h2>
            <p className="mt-2 text-sm text-slate-700">{item.prescription}</p>
            <p className="mt-3 text-sm text-slate-600">{item.doctor.fullName}, {item.doctor.specialization}, каб. {item.doctor.cabinet}</p>
            {item.appointment ? <p className="text-sm text-slate-600">Приём: {formatDateTime(item.appointment.scheduledAt)}</p> : null}
            {item.attachmentsUrl ? (
              <a className="mt-2 inline-flex text-sm font-medium text-emerald-700" href={item.attachmentsUrl} target="_blank" rel="noreferrer noopener">
                Открыть вложение
              </a>
            ) : null}
          </Card>
        ))}
      </div>
      <Pagination page={page} total={total} limit={limit} onPage={setPage} />
    </div>
  );
}
