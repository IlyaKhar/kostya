import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { adminApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { Badge, EmptyState, PageHeader, Pagination, Skeleton } from '../../components/ui/Card';
import { FormInput, SelectField, TextAreaField } from '../../components/ui/FormInput';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { useQueryPage } from '../../hooks/useQueryPage';
import type { Appointment, AppointmentStatus } from '../../types';
import { formatDateTime, toClinicInput } from '../../utils/datetime';
import { appointmentStatusLabel } from '../../utils/labels';

interface Lookups {
  patients: Array<{ id: string; fullName: string }>;
  doctors: Array<{ id: string; fullName: string; specialization: string }>;
}

const empty = { patientId: '', doctorId: '', scheduledAt: '', status: 'pending', notes: '' };

export function AdminAppointmentsPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [lookups, setLookups] = useState<Lookups>({ patients: [], doctors: [] });
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const list = useQueryPage<Appointment>(`${query}|${status}`, (page) =>
    adminApi.appointments({ page, search: query, status, limit: 8 }).then((response) => response.data),
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    adminApi.lookups().then((response) => setLookups(response.data)).catch(() => undefined);
  }, []);

  const set = (key: keyof typeof empty, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const save = async () => {
    try {
      await adminApi.saveAppointment(editing, form);
      toast.success('Запись сохранена');
      setOpen(false);
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Удалить запись?')) return;
    try {
      await adminApi.deleteAppointment(id);
      toast.success('Запись удалена');
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader title="Записи" subtitle="Подтверждение, перенос и отмена приёмов." action={<Button onClick={() => { setEditing(null); setForm(empty); setOpen(true); }}>Создать запись</Button>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <input className="min-h-11 rounded-xl border border-sky-200 px-3" placeholder="Пациент, врач или комментарий" aria-label="Поиск записей" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select className="min-h-11 rounded-xl border border-sky-200 px-3" aria-label="Статус" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">Все статусы</option>
          {Object.entries(appointmentStatusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {list.loading ? <Skeleton className="h-40" /> : null}
      {!list.loading && list.error ? <EmptyState title="Ошибка" text={list.error} /> : null}
      {!list.loading && !list.error && list.items.length === 0 ? <EmptyState title="Записей нет" text="Создайте приём или сбросьте фильтр." /> : null}
      <div className="grid gap-3">
        {list.items.map((item) => (
          <article key={item.id} className="rounded-3xl border border-sky-100 bg-white p-4">
            <div className="flex flex-col gap-2 md:flex-row md:justify-between">
              <div>
                <h2 className="font-semibold">{item.patient?.fullName} → {item.doctor.fullName}</h2>
                <p className="text-sm text-slate-600">{formatDateTime(item.scheduledAt)} · {item.doctor.specialization}, каб. {item.doctor.cabinet}</p>
                {item.notes ? <p className="mt-1 text-sm">{item.notes}</p> : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={item.status === 'confirmed' ? 'green' : item.status === 'cancelled' ? 'rose' : 'amber'}>{appointmentStatusLabel[item.status]}</Badge>
                <Button variant="secondary" onClick={() => { setEditing(item.id); setForm({ patientId: item.patient?.id ?? '', doctorId: item.doctor.id, scheduledAt: toClinicInput(item.scheduledAt), status: item.status, notes: item.notes }); setOpen(true); }}>Изменить</Button>
                <Button variant="danger" onClick={() => remove(item.id)}>Удалить</Button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <Pagination page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
      {open ? (
        <Modal title={editing ? 'Изменить запись' : 'Новая запись'} onClose={() => setOpen(false)}>
          <div className="space-y-3">
            <SelectField label="Пациент" value={form.patientId} onChange={(event) => set('patientId', event.target.value)} required>
              <option value="">Выберите</option>
              {lookups.patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.fullName}</option>)}
            </SelectField>
            <SelectField label="Врач" value={form.doctorId} onChange={(event) => set('doctorId', event.target.value)} required>
              <option value="">Выберите</option>
              {lookups.doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.fullName} · {doctor.specialization}</option>)}
            </SelectField>
            <FormInput label="Дата и время" type="datetime-local" value={form.scheduledAt} onChange={(event) => set('scheduledAt', event.target.value)} required />
            <SelectField label="Статус" value={form.status} onChange={(event) => set('status', event.target.value as AppointmentStatus)}>
              {Object.entries(appointmentStatusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </SelectField>
            <TextAreaField label="Комментарий" value={form.notes} onChange={(event) => set('notes', event.target.value)} />
            <Button onClick={save}>Сохранить</Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
