import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-sky-50 px-4">
      <section className="max-w-lg rounded-3xl bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-medium text-emerald-700">404</p>
        <h1 className="mt-2 text-3xl font-semibold text-sky-950">Страница не найдена</h1>
        <p className="mt-3 text-slate-600">Такого адреса в кабинете нет. Проверьте ссылку или вернитесь на главную.</p>
        <Link className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-emerald-600 px-4 text-white" to="/">
          На главную
        </Link>
      </section>
    </main>
  );
}
