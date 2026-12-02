import { useEffect, useState } from 'react';
import { getErrorMessage } from '../api/client';

export function useQueryPage<T>(key: string, loader: (page: number) => Promise<{ items: T[]; total: number; limit: number }>) {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    setPage(1);
  }, [key]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loader(page)
      .then((result) => {
        if (!active) return;
        setItems(result.items);
        setTotal(result.total);
        setLimit(result.limit);
        setError('');
      })
      .catch((reason) => {
        if (active) setError(getErrorMessage(reason));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, key, version]);

  return { page, setPage, items, total, limit, loading, error, reload: () => setVersion((value) => value + 1) };
}
