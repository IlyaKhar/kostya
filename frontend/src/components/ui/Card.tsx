import type { ReactNode } from 'react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl border border-sky-100 bg-white p-5 shadow-sm ${className}`}>{children}</section>;
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold text-sky-950 md:text-3xl">{title}</h1>
        {subtitle ? <p className="mt-1 max-w-2xl text-sky-900/80">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-sky-100 ${className}`} />;
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-sky-200 bg-white px-6 py-10 text-center">
      <h2 className="text-lg font-semibold text-sky-950">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">{text}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Badge({ children, tone = 'sky' }: { children: ReactNode; tone?: 'sky' | 'green' | 'amber' | 'rose' | 'slate' }) {
  const tones = {
    sky: 'bg-sky-100 text-sky-900',
    green: 'bg-emerald-100 text-emerald-800',
    amber: 'bg-amber-100 text-amber-900',
    rose: 'bg-rose-100 text-rose-800',
    slate: 'bg-slate-100 text-slate-700',
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Pagination({ page, total, limit, onPage }: { page: number; total: number; limit: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between gap-3">
      <p className="text-sm text-slate-600">
        Страница {page} из {pages}
      </p>
      <div className="flex gap-2">
        <button className="min-h-11 rounded-xl border border-sky-200 bg-white px-3 text-sm disabled:opacity-50" type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Назад
        </button>
        <button className="min-h-11 rounded-xl border border-sky-200 bg-white px-3 text-sm disabled:opacity-50" type="button" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Дальше
        </button>
      </div>
    </div>
  );
}
