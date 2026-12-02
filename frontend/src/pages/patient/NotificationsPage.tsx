import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { patientApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { Card, EmptyState, PageHeader, Pagination, Skeleton } from '../../components/ui/Card';
import { useToast } from '../../context/ToastContext';
import type { NotificationItem } from '../../types';
import { formatDateTime } from '../../utils/datetime';

export function NotificationsPage() {
  const toast = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');

  const load = () => {
    setLoading(true);
    patientApi
      .notifications({ page, unread: filter || undefined })
      .then((response) => {
        setItems(response.data.items);
        setTotal(response.data.total);
        setLimit(response.data.limit);
        setError('');
      })
      .catch((reason) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [page, filter]);

  const mark = async (id: string) => {
    try {
      await patientApi.markRead(id);
      load();
    } catch (reason) {
      toast.error(getErrorMessage(reason));
    }
  };

  const markAll = async () => {
    try {
      await patientApi.markAllRead();
      toast.success('Все уведомления прочитаны');
      load();
    } catch (reason) {
      toast.error(getErrorMessage(reason));
    }
  };

  return (
    <div>
      <PageHeader title="Уведомления" subtitle="Напоминания о приёмах и готовность анализов." action={<Button variant="secondary" onClick={markAll}>Прочитать все</Button>} />
      <label className="mb-4 block text-sm">Показать
        <select className="mt-1 min-h-11 rounded-xl border border-sky-200 px-3" value={filter} onChange={(event) => { setPage(1); setFilter(event.target.value); }}>
          <option value="">Все</option>
          <option value="true">Непрочитанные</option>
          <option value="false">Прочитанные</option>
        </select>
      </label>
      {loading ? <Skeleton className="h-40" /> : null}
      {!loading && error ? <EmptyState title="Ошибка загрузки" text={error} /> : null}
      {!loading && !error && items.length === 0 ? <EmptyState title="Уведомлений нет" text="Когда клиника отправит сообщение, оно появится здесь." /> : null}
      <div className="grid gap-3">
        {items.map((item) => (
          <Card key={item.id} className={item.isRead ? '' : 'border-emerald-200 bg-emerald-50/40'}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="font-semibold text-sky-950">{item.title}</h2>
                <p className="mt-1 text-sm text-slate-700">{item.body}</p>
                <p className="mt-2 text-xs text-slate-500">{formatDateTime(item.createdAt)}</p>
              </div>
              {!item.isRead ? <Button variant="secondary" onClick={() => mark(item.id)}>Прочитано</Button> : <span className="text-sm text-slate-500">Прочитано</span>}
            </div>
          </Card>
        ))}
      </div>
      <Pagination page={page} total={total} limit={limit} onPage={setPage} />
    </div>
  );
}
