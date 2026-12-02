import { useEffect, useState } from 'react';
import axios from 'axios';
import { getErrorMessage } from '../../api/client';
import { adminApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { EmptyState, PageHeader, Pagination, Skeleton } from '../../components/ui/Card';
import { FormInput, TextAreaField } from '../../components/ui/FormInput';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { useQueryPage } from '../../hooks/useQueryPage';
import { formatPhone } from '../../utils/phone';

interface DoctorRow {
  id: string;
  specialization: string;
  cabinet: string;
  bio: string;
  user: { id: string; fullName: string; email: string; phone: string | null };
}

const empty = { fullName: '', email: '', phone: '', password: '', specialization: '', cabinet: '', bio: '' };

export function AdminDoctorsPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<DoctorRow | null>(null);
  const [open, setOpen] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const list = useQueryPage<DoctorRow>(query, (page) => adminApi.doctors({ page, search: query, limit: 8 }).then((response) => response.data));

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const set = (key: keyof typeof empty, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const save = async () => {
    try {
      await adminApi.saveDoctor(editing?.id ?? null, form);
      toast.success(editing ? 'Врач обновлён' : 'Врач добавлен');
      setOpen(false);
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (force: boolean) => {
    if (!removeId) return;
    try {
      await adminApi.deleteDoctor(removeId, force);
      toast.success('Врач удалён');
      setRemoveId(null);
      list.reload();
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409 && !force) {
        const yes = window.confirm('Удалить врача вместе с записями и картами?');
        if (yes) await remove(true);
        return;
      }
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader title="Врачи" subtitle="Специализация, кабинет и учётная запись для входа." action={<Button onClick={() => { setEditing(null); setForm(empty); setOpen(true); }}>Добавить врача</Button>} />
      <input className="mb-4 min-h-11 w-full rounded-xl border border-sky-200 px-3" placeholder="Поиск" aria-label="Поиск врачей" value={search} onChange={(event) => setSearch(event.target.value)} />
      {list.loading ? <Skeleton className="h-40" /> : null}
      {!list.loading && list.error ? <EmptyState title="Ошибка" text={list.error} /> : null}
      {!list.loading && !list.error && list.items.length === 0 ? <EmptyState title="Врачей нет" text="Добавьте первого специалиста." /> : null}
      <div className="grid gap-3">
        {list.items.map((doctor) => (
          <article key={doctor.id} className="rounded-3xl border border-sky-100 bg-white p-4">
            <h2 className="font-semibold">{doctor.user.fullName}</h2>
            <p className="text-sm text-slate-600">{doctor.specialization} · кабинет {doctor.cabinet}</p>
            <p className="text-sm text-slate-600">{doctor.user.email}</p>
            <p className="mt-2 text-sm">{doctor.bio}</p>
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" onClick={() => { setEditing(doctor); setForm({ fullName: doctor.user.fullName, email: doctor.user.email, phone: doctor.user.phone ?? '', password: '', specialization: doctor.specialization, cabinet: doctor.cabinet, bio: doctor.bio }); setOpen(true); }}>Изменить</Button>
              <Button variant="danger" onClick={() => setRemoveId(doctor.id)}>Удалить</Button>
            </div>
          </article>
        ))}
      </div>
      <Pagination page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
      {open ? (
        <Modal title={editing ? 'Карточка врача' : 'Новый врач'} onClose={() => setOpen(false)}>
          <div className="space-y-3">
            <FormInput label="ФИО" required value={form.fullName} onChange={(event) => set('fullName', event.target.value)} />
            <FormInput label="Email" type="email" required value={form.email} onChange={(event) => set('email', event.target.value)} />
            <FormInput label="Телефон" value={form.phone} onChange={(event) => set('phone', formatPhone(event.target.value))} />
            <FormInput label={editing ? 'Новый пароль' : 'Пароль'} type="password" value={form.password} onChange={(event) => set('password', event.target.value)} />
            <FormInput label="Специализация" required value={form.specialization} onChange={(event) => set('specialization', event.target.value)} />
            <FormInput label="Кабинет" required value={form.cabinet} onChange={(event) => set('cabinet', event.target.value)} />
            <TextAreaField label="О враче" required value={form.bio} onChange={(event) => set('bio', event.target.value)} />
            <Button onClick={save}>Сохранить</Button>
          </div>
        </Modal>
      ) : null}
      {removeId ? (
        <Modal title="Удалить врача?" onClose={() => setRemoveId(null)}>
          <div className="flex gap-2">
            <Button variant="danger" onClick={() => remove(false)}>Удалить</Button>
            <Button variant="secondary" onClick={() => setRemoveId(null)}>Отмена</Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
