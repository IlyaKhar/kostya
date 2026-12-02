import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { adminApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { Badge, EmptyState, PageHeader, Pagination, Skeleton } from '../../components/ui/Card';
import { FormInput, SelectField, TextAreaField } from '../../components/ui/FormInput';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { useQueryPage } from '../../hooks/useQueryPage';
import type { NotificationItem, Role } from '../../types';
import { formatDateTime } from '../../utils/datetime';
import { roleLabel } from '../../utils/labels';

interface Lookups {
  users: Array<{ id: string; fullName: string; role: Role }>;
}

export function AdminNotificationsPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [lookups, setLookups] = useState<Lookups>({ users: [] });
  const [open, setOpen] = useState<'one' | 'all' | null>(null);
  const [userId, setUserId] = useState('');
  const [audience, setAudience] = useState('patients');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const list = useQueryPage<NotificationItem>(query, (page) => adminApi.notifications({ page, search: query, limit: 8 }).then((response) => response.data));

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    adminApi.lookups().then((response) => setLookups(response.data)).catch(() => undefined);
  }, []);

  const sendOne = async () => {
    try {
      await adminApi.createNotification({ userId, title, body });
      toast.success('Уведомление отправлено');
      setOpen(null);
      setTitle('');
      setBody('');
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const sendAll = async () => {
    try {
      const response = await adminApi.broadcast({ audience, userId: audience === 'user' ? userId : undefined, title, body });
      toast.success(`Отправлено: ${response.data.sent}`);
      setOpen(null);
      setTitle('');
      setBody('');
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (id: string) => {
    try {
      await adminApi.deleteNotification(id);
      toast.success('Уведомление удалено');
      list.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader
        title="Уведомления"
        subtitle="Личное сообщение или рассылка пациентам и врачам."
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setOpen('one')}>Одному</Button>
            <Button onClick={() => setOpen('all')}>Рассылка</Button>
          </div>
        }
      />
      <input className="mb-4 min-h-11 w-full rounded-xl border border-sky-200 px-3" aria-label="Поиск уведомлений" placeholder="Заголовок, текст или получатель" value={search} onChange={(event) => setSearch(event.target.value)} />
      {list.loading ? <Skeleton className="h-40" /> : null}
      {!list.loading && list.error ? <EmptyState title="Ошибка" text={list.error} /> : null}
      {!list.loading && !list.error && list.items.length === 0 ? <EmptyState title="Сообщений нет" text="Отправьте первое уведомление." /> : null}
      <div className="grid gap-3">
        {list.items.map((item) => (
          <article key={item.id} className="rounded-3xl border border-sky-100 bg-white p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
              <div>
                <h2 className="font-semibold">{item.title}</h2>
                <p className="text-sm">{item.body}</p>
                <p className="mt-1 text-sm text-slate-600">{item.user?.fullName} · {item.user ? roleLabel[item.user.role] : ''} · {formatDateTime(item.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={item.isRead ? 'slate' : 'green'}>{item.isRead ? 'Прочитано' : 'Новое'}</Badge>
                <Button variant="danger" onClick={() => remove(item.id)}>Удалить</Button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <Pagination page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
      {open ? (
        <Modal title={open === 'one' ? 'Сообщение пользователю' : 'Рассылка'} onClose={() => setOpen(null)}>
          <div className="space-y-3">
            {open === 'one' ? (
              <SelectField label="Получатель" value={userId} onChange={(event) => setUserId(event.target.value)} required>
                <option value="">Выберите</option>
                {lookups.users.map((user) => <option key={user.id} value={user.id}>{user.fullName} · {roleLabel[user.role]}</option>)}
              </SelectField>
            ) : (
              <SelectField label="Аудитория" value={audience} onChange={(event) => setAudience(event.target.value)}>
                <option value="patients">Все пациенты</option>
                <option value="doctors">Все врачи</option>
                <option value="all">Все пользователи</option>
                <option value="user">Один пользователь</option>
              </SelectField>
            )}
            {open === 'all' && audience === 'user' ? (
              <SelectField label="Получатель" value={userId} onChange={(event) => setUserId(event.target.value)}>
                <option value="">Выберите</option>
                {lookups.users.map((user) => <option key={user.id} value={user.id}>{user.fullName}</option>)}
              </SelectField>
            ) : null}
            <FormInput label="Заголовок" required value={title} onChange={(event) => setTitle(event.target.value)} />
            <TextAreaField label="Текст" required value={body} onChange={(event) => setBody(event.target.value)} />
            <Button onClick={open === 'one' ? sendOne : sendAll}>Отправить</Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
