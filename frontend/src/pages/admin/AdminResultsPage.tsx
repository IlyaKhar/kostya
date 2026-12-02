import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { adminApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { Badge, EmptyState, PageHeader, Pagination, Skeleton } from '../../components/ui/Card';
import { FormInput, SelectField } from '../../components/ui/FormInput';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { useQueryPage } from '../../hooks/useQueryPage';
import type { TestResult, TestStatus } from '../../types';
import { formatDate, toClinicDate } from '../../utils/datetime';
import { testStatusLabel } from '../../utils/labels';

interface Lookups {
  patients: Array<{ id: string; fullName: string }>;
}

const empty = { patientId: '', recordId: '', testName: '', resultValue: '', referenceRange: '', resultDate: '', status: 'processing' };

export function AdminResultsPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [lookups, setLookups] = useState<Lookups>({ patients: [] });
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const list = useQueryPage<TestResult>(`${query}|${status}`, (page) => adminApi.results({ page, search: query, status, limit: 8 }).then((response) => response.data));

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
      await adminApi.saveResult(editing, form);
      toast.success('Результат сохранён');
      setOpen(false);
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };
  const remove = async (id: string) => {
    if (!window.confirm('Удалить результат?')) return;
    try {
      await adminApi.deleteResult(id);
      toast.success('Результат удалён');
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader title="Результаты анализов" subtitle="Отметьте готовность — пациент получит уведомление." action={<Button onClick={() => { setEditing(null); setForm(empty); setOpen(true); }}>Добавить</Button>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <input className="min-h-11 rounded-xl border border-sky-200 px-3" aria-label="Поиск анализов" placeholder="Название или пациент" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select className="min-h-11 rounded-xl border border-sky-200 px-3" aria-label="Статус анализа" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">Все</option>
          <option value="ready">Готов</option>
          <option value="processing">В работе</option>
        </select>
      </div>
      {list.loading ? <Skeleton className="h-40" /> : null}
      {!list.loading && list.error ? <EmptyState title="Ошибка" text={list.error} /> : null}
      {!list.loading && !list.error && list.items.length === 0 ? <EmptyState title="Результатов нет" text="Добавьте лабораторные данные." /> : null}
      <div className="grid gap-3 md:grid-cols-2">
        {list.items.map((item) => (
          <article key={item.id} className="rounded-3xl border border-sky-100 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold">{item.testName}</h2>
              <Badge tone={item.status === 'ready' ? 'green' : 'amber'}>{testStatusLabel[item.status]}</Badge>
            </div>
            <p className="mt-2 text-lg">{item.resultValue}</p>
            <p className="text-sm text-slate-600">Референс {item.referenceRange}</p>
            <p className="text-sm text-slate-600">{item.patient?.fullName} · {formatDate(item.resultDate)}</p>
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" onClick={() => { setEditing(item.id); setForm({ patientId: item.patient?.id ?? '', recordId: item.record?.id ?? '', testName: item.testName, resultValue: item.resultValue, referenceRange: item.referenceRange, resultDate: toClinicDate(item.resultDate), status: item.status }); setOpen(true); }}>Изменить</Button>
              <Button variant="danger" onClick={() => remove(item.id)}>Удалить</Button>
            </div>
          </article>
        ))}
      </div>
      <Pagination page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
      {open ? (
        <Modal title={editing ? 'Изменить результат' : 'Новый результат'} onClose={() => setOpen(false)}>
          <div className="space-y-3">
            <SelectField label="Пациент" required value={form.patientId} onChange={(event) => set('patientId', event.target.value)}>
              <option value="">Выберите</option>
              {lookups.patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.fullName}</option>)}
            </SelectField>
            <FormInput label="ID медкарты" value={form.recordId} onChange={(event) => set('recordId', event.target.value)} />
            <FormInput label="Анализ" required value={form.testName} onChange={(event) => set('testName', event.target.value)} />
            <FormInput label="Значение" required value={form.resultValue} onChange={(event) => set('resultValue', event.target.value)} />
            <FormInput label="Референс" required value={form.referenceRange} onChange={(event) => set('referenceRange', event.target.value)} />
            <FormInput label="Дата" type="date" required value={form.resultDate} onChange={(event) => set('resultDate', event.target.value)} />
            <SelectField label="Статус" value={form.status} onChange={(event) => set('status', event.target.value as TestStatus)}>
              <option value="processing">В работе</option>
              <option value="ready">Готов</option>
            </SelectField>
            <Button onClick={save}>Сохранить</Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
