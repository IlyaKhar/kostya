import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { patientApi } from '../../api/endpoints';
import { Badge, Card, EmptyState, PageHeader, Pagination, Skeleton } from '../../components/ui/Card';
import type { TestResult } from '../../types';
import { formatDate } from '../../utils/datetime';
import { testStatusLabel } from '../../utils/labels';

export function TestResultsPage() {
  const [items, setItems] = useState<TestResult[]>([]);
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    patientApi
      .results({ page, status: status || undefined, from: from || undefined, to: to || undefined })
      .then((response) => {
        setItems(response.data.items);
        setTotal(response.data.total);
        setLimit(response.data.limit);
        setError('');
      })
      .catch((reason) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
  }, [page, status, from, to]);

  return (
    <div>
      <PageHeader title="Результаты анализов" subtitle="Готовые заключения и исследования, которые ещё выполняются." />
      <div className="mb-4 grid gap-3 md:grid-cols-3">
        <label className="text-sm">Статус
          <select className="mt-1 min-h-11 w-full rounded-xl border border-sky-200 px-3" value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }}>
            <option value="">Все</option>
            <option value="ready">Готов</option>
            <option value="processing">В работе</option>
          </select>
        </label>
        <label className="text-sm">С даты
          <input className="mt-1 min-h-11 w-full rounded-xl border border-sky-200 px-3" type="date" value={from} onChange={(event) => { setPage(1); setFrom(event.target.value); }} />
        </label>
        <label className="text-sm">По дату
          <input className="mt-1 min-h-11 w-full rounded-xl border border-sky-200 px-3" type="date" value={to} onChange={(event) => { setPage(1); setTo(event.target.value); }} />
        </label>
      </div>
      {loading ? <Skeleton className="h-40" /> : null}
      {!loading && error ? <EmptyState title="Ошибка загрузки" text={error} /> : null}
      {!loading && !error && items.length === 0 ? <EmptyState title="Анализов нет" text="Когда лаборатория выложит результат, он появится в этом списке." /> : null}
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((item) => (
          <Card key={item.id}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-semibold text-sky-950">{item.testName}</h2>
              <Badge tone={item.status === 'ready' ? 'green' : 'amber'}>{testStatusLabel[item.status]}</Badge>
            </div>
            <p className="mt-3 text-2xl font-semibold text-emerald-800">{item.resultValue}</p>
            <p className="text-sm text-slate-600">Референс: {item.referenceRange}</p>
            <p className="mt-2 text-sm text-slate-500">{formatDate(item.resultDate)}</p>
            {item.record ? <p className="mt-2 text-sm text-slate-600">Карта: {item.record.diagnosis}</p> : null}
          </Card>
        ))}
      </div>
      <Pagination page={page} total={total} limit={limit} onPage={setPage} />
    </div>
  );
}
