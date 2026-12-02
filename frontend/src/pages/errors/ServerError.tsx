import { Link } from 'react-router-dom';

export function ServerError({ onRetry }: { onRetry?: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center bg-sky-50 px-4">
      <section className="max-w-lg rounded-3xl bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-medium text-rose-700">500</p>
        <h1 className="mt-2 text-3xl font-semibold text-sky-950">Что-то пошло не так</h1>
        <p className="mt-3 text-slate-600">Сервис не смог обработать запрос. Попробуйте обновить страницу. Если ошибка повторяется, обратитесь в регистратуру.</p>
        <div className="mt-6 flex justify-center gap-3">
          <button className="min-h-11 rounded-xl bg-emerald-600 px-4 text-white" type="button" onClick={onRetry ?? (() => window.location.reload())}>
            Обновить
          </button>
          <Link className="inline-flex min-h-11 items-center rounded-xl border border-sky-200 px-4" to="/">
            На главную
          </Link>
        </div>
      </section>
    </main>
  );
}
