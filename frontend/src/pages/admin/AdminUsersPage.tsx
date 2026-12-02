import { useEffect, useState } from 'react';
import axios from 'axios';
import { getErrorMessage } from '../../api/client';
import { adminApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { Badge, EmptyState, PageHeader, Pagination, Skeleton } from '../../components/ui/Card';
import { FormInput, SelectField, TextAreaField } from '../../components/ui/FormInput';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { useQueryPage } from '../../hooks/useQueryPage';
import type { User } from '../../types';
import { roleLabel } from '../../utils/labels';
import { formatPhone } from '../../utils/phone';

const empty = { fullName: '', email: '', phone: '', password: '', role: 'patient', specialization: '', cabinet: '', bio: '' };

export function AdminUsersPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const list = useQueryPage<User>(`${query}|${role}`, (page) =>
    adminApi.users({ page, search: query, role: role || undefined, limit: 8 }).then((response) => response.data),
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const set = (key: keyof typeof empty, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const save = async () => {
    try {
      await adminApi.saveUser(editing?.id ?? null, form);
      toast.success(editing ? 'Пользователь обновлён' : 'Пользователь создан');
      setOpen(false);
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (force: boolean) => {
    if (!removeId) return;
    try {
      await adminApi.deleteUser(removeId, force);
      toast.success('Пользователь удалён');
      setRemoveId(null);
      list.reload();
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409 && !force) {
        const yes = window.confirm('Удалить пользователя вместе с медицинскими данными?');
        if (yes) await remove(true);
        return;
      }
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader title="Пользователи" subtitle="Роли, контакты и пароли. Врача можно создать и здесь, и в разделе «Врачи»." action={<Button onClick={() => { setEditing(null); setForm(empty); setOpen(true); }}>Добавить</Button>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <input className="min-h-11 rounded-xl border border-sky-200 px-3" placeholder="Поиск по имени, email или телефону" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Поиск пользователей" />
        <select className="min-h-11 rounded-xl border border-sky-200 px-3" value={role} onChange={(event) => setRole(event.target.value)} aria-label="Фильтр роли">
          <option value="">Все роли</option>
          <option value="patient">Пациенты</option>
          <option value="doctor">Врачи</option>
          <option value="admin">Администраторы</option>
        </select>
      </div>
      {list.loading ? <Skeleton className="h-40" /> : null}
      {!list.loading && list.error ? <EmptyState title="Ошибка" text={list.error} /> : null}
      {!list.loading && !list.error && list.items.length === 0 ? <EmptyState title="Никого не нашли" text="Измените поиск или добавьте пользователя." /> : null}
      <div className="grid gap-3">
        {list.items.map((user) => (
          <article key={user.id} className="rounded-3xl border border-sky-100 bg-white p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-semibold">{user.fullName}</h2>
                <p className="text-sm text-slate-600">{user.email}</p>
                <p className="text-sm text-slate-600">{user.phone || 'Телефон не указан'}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge>{roleLabel[user.role]}</Badge>
                <Button variant="secondary" onClick={() => { setEditing(user); setForm({ ...empty, fullName: user.fullName, email: user.email, phone: user.phone ?? '', role: user.role, specialization: user.doctorProfile?.specialization ?? '', cabinet: user.doctorProfile?.cabinet ?? '' }); setOpen(true); }}>Изменить</Button>
                <Button variant="danger" onClick={() => setRemoveId(user.id)}>Удалить</Button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <Pagination page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
      {open ? (
        <Modal title={editing ? 'Редактирование пользователя' : 'Новый пользователь'} onClose={() => setOpen(false)}>
          <div className="space-y-3">
            <FormInput label="ФИО" value={form.fullName} onChange={(event) => set('fullName', event.target.value)} required />
            <FormInput label="Email" type="email" value={form.email} onChange={(event) => set('email', event.target.value)} required />
            <FormInput label="Телефон" value={form.phone} onChange={(event) => set('phone', formatPhone(event.target.value))} hint="Можно оставить пустым для сотрудника" />
            <FormInput label={editing ? 'Новый пароль' : 'Пароль'} type="password" value={form.password} onChange={(event) => set('password', event.target.value)} hint="Минимум 8 символов, буквы и цифры" />
            <SelectField label="Роль" value={form.role} onChange={(event) => set('role', event.target.value)}>
              <option value="patient">Пациент</option>
              <option value="doctor">Врач</option>
              <option value="admin">Администратор</option>
            </SelectField>
            {form.role === 'doctor' ? (
              <>
                <FormInput label="Специализация" value={form.specialization} onChange={(event) => set('specialization', event.target.value)} />
                <FormInput label="Кабинет" value={form.cabinet} onChange={(event) => set('cabinet', event.target.value)} />
                <TextAreaField label="Биография" value={form.bio} onChange={(event) => set('bio', event.target.value)} />
              </>
            ) : null}
            <Button onClick={save}>Сохранить</Button>
          </div>
        </Modal>
      ) : null}
      {removeId ? (
        <Modal title="Удалить пользователя?" onClose={() => setRemoveId(null)}>
          <p className="text-sm text-slate-600">Если есть записи и карты, система попросит подтвердить удаление вместе с ними.</p>
          <div className="mt-4 flex gap-2">
            <Button variant="danger" onClick={() => remove(false)}>Удалить</Button>
            <Button variant="secondary" onClick={() => setRemoveId(null)}>Отмена</Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
