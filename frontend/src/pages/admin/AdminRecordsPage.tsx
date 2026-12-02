import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { adminApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { EmptyState, PageHeader, Pagination, Skeleton } from '../../components/ui/Card';
import { FormInput, SelectField, TextAreaField } from '../../components/ui/FormInput';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { useQueryPage } from '../../hooks/useQueryPage';
import type { MedicalRecord } from '../../types';
import { formatDate, toClinicDate } from '../../utils/datetime';

interface Lookups {
  patients: Array<{ id: string; fullName: string }>;
  doctors: Array<{ id: string; fullName: string; specialization: string }>;
}

const empty = { patientId: '', doctorId: '', appointmentId: '', diagnosis: '', prescription: '', recordDate: '', attachmentsUrl: '' };

export function AdminRecordsPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [lookups, setLookups] = useState<Lookups>({ patients: [], doctors: [] });
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const list = useQueryPage<MedicalRecord>(query, (page) => adminApi.records({ page, search: query, limit: 8 }).then((response) => response.data));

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
      await adminApi.saveRecord(editing, form);
      toast.success('Медкарта сохранена');
      setOpen(false);
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };
  const remove = async (id: string) => {
    if (!window.confirm('Удалить медкарту?')) return;
    try {
      await adminApi.deleteRecord(id);
      toast.success('Медкарта удалена');
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader title="Медицинские карты" subtitle="Диагнозы и назначения, при необходимости со ссылкой на приём." action={<Button onClick={() => { setEditing(null); setForm(empty); setOpen(true); }}>Добавить</Button>} />
      <input className="mb-4 min-h-11 w-full rounded-xl border border-sky-200 px-3" aria-label="Поиск карт" placeholder="Диагноз, пациент или врач" value={search} onChange={(event) => setSearch(event.target.value)} />
      {list.loading ? <Skeleton className="h-40" /> : null}
      {!list.loading && list.error ? <EmptyState title="Ошибка" text={list.error} /> : null}
      {!list.loading && !list.error && list.items.length === 0 ? <EmptyState title="Карт нет" text="Добавьте первую запись истории болезни." /> : null}
      <div className="grid gap-3">
        {list.items.map((item) => (
          <article key={item.id} className="rounded-3xl border border-sky-100 bg-white p-4">
            <p className="text-sm text-slate-500">{formatDate(item.recordDate)} · {item.patient?.fullName}</p>
            <h2 className="font-semibold">{item.diagnosis}</h2>
            <p className="mt-1 text-sm">{item.prescription}</p>
            <p className="mt-1 text-sm text-slate-600">{item.doctor.fullName}</p>
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" onClick={() => { setEditing(item.id); setForm({ patientId: item.patient?.id ?? '', doctorId: item.doctor.id, appointmentId: item.appointment?.id ?? '', diagnosis: item.diagnosis, prescription: item.prescription, recordDate: toClinicDate(item.recordDate), attachmentsUrl: item.attachmentsUrl ?? '' }); setOpen(true); }}>Изменить</Button>
              <Button variant="danger" onClick={() => remove(item.id)}>Удалить</Button>
            </div>
          </article>
        ))}
      </div>
      <Pagination page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
      {open ? (
        <Modal title={editing ? 'Изменить карту' : 'Новая карта'} onClose={() => setOpen(false)}>
          <div className="space-y-3">
            <SelectField label="Пациент" required value={form.patientId} onChange={(event) => set('patientId', event.target.value)}>
              <option value="">Выберите</option>
              {lookups.patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.fullName}</option>)}
            </SelectField>
            <SelectField label="Врач" required value={form.doctorId} onChange={(event) => set('doctorId', event.target.value)}>
              <option value="">Выберите</option>
              {lookups.doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.fullName}</option>)}
            </SelectField>
            <FormInput label="ID приёма" hint="Необязательно. UUID приёма этого пациента у этого врача." value={form.appointmentId} onChange={(event) => set('appointmentId', event.target.value)} />
            <FormInput label="Дата" type="date" required value={form.recordDate} onChange={(event) => set('recordDate', event.target.value)} />
            <TextAreaField label="Диагноз" required value={form.diagnosis} onChange={(event) => set('diagnosis', event.target.value)} />
            <TextAreaField label="Назначения" required value={form.prescription} onChange={(event) => set('prescription', event.target.value)} />
            <FormInput label="Ссылка на вложение" value={form.attachmentsUrl} onChange={(event) => set('attachmentsUrl', event.target.value)} />
            <Button onClick={save}>Сохранить</Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
