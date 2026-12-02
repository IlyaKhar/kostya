import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { homePath, roleLabel } from '../../utils/labels';

const patientLinks = [
  { to: '/dashboard', label: 'Обзор' },
  { to: '/appointments', label: 'Записи' },
  { to: '/medical-history', label: 'История' },
  { to: '/test-results', label: 'Анализы' },
  { to: '/notifications', label: 'Уведомления' },
  { to: '/profile', label: 'Профиль' },
];

const doctorLinks = [
  { to: '/doctor', label: 'Мои приёмы' },
  { to: '/notifications', label: 'Уведомления' },
  { to: '/profile', label: 'Профиль' },
];

const adminLinks = [
  { to: '/admin', label: 'Сводка' },
  { to: '/admin/users', label: 'Пользователи' },
  { to: '/admin/doctors', label: 'Врачи' },
  { to: '/admin/appointments', label: 'Записи' },
  { to: '/admin/records', label: 'Медкарты' },
  { to: '/admin/results', label: 'Анализы' },
  { to: '/admin/notifications', label: 'Уведомления' },
];

function linkClass(active: boolean) {
  return `rounded-xl px-3 py-2 text-sm font-medium ${active ? 'bg-emerald-600 text-white' : 'text-sky-950 hover:bg-sky-100'}`;
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const isAdmin = user?.role === 'admin';
  const links = user?.role === 'admin' ? adminLinks : user?.role === 'doctor' ? doctorLinks : patientLinks;

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const onLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-white focus:px-3 focus:py-2">
        К содержанию
      </a>
      <header className="sticky top-0 z-30 border-b border-sky-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3">
          <button className="min-h-11 rounded-xl px-3 md:hidden" type="button" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((value) => !value)}>
            Меню
          </button>
          <NavLink to={user ? homePath(user.role) : '/'} className="mr-auto flex items-center gap-2 font-semibold text-sky-950">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-600 text-lg text-white" aria-hidden="true">
              +
            </span>
            <span>
              Здоровое тело
              <span className="block text-xs font-normal text-sky-700">Частная клиника</span>
            </span>
          </NavLink>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Основная навигация">
            {links.slice(0, isAdmin ? 4 : links.length).map((link) => (
              <NavLink key={link.to} to={link.to} end={link.to === '/admin'} className={({ isActive }) => linkClass(isActive)}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          {user ? (
            <div className="hidden text-right xl:block">
              <p className="text-sm font-medium">{user.fullName}</p>
              <p className="text-xs text-slate-500">{roleLabel[user.role]}</p>
            </div>
          ) : null}
          <button className="min-h-11 rounded-xl px-3 text-sm text-sky-900 hover:bg-sky-50" type="button" onClick={onLogout}>
            Выйти
          </button>
        </div>
        {open ? (
          <nav id="mobile-nav" className="flex flex-col gap-1 border-t border-sky-100 px-4 py-3 md:hidden" aria-label="Мобильная навигация">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.to === '/admin'} className={({ isActive }) => linkClass(isActive)}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        ) : null}
      </header>
      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-6 px-4 py-6 md:px-6">
        {isAdmin ? (
          <aside className="hidden w-56 shrink-0 md:block">
            <nav className="sticky top-24 flex flex-col gap-1" aria-label="Админ-панель">
              {adminLinks.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.to === '/admin'} className={({ isActive }) => linkClass(isActive)}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </aside>
        ) : null}
        <main id="main" className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
      <footer className="border-t border-sky-100 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-5 text-sm text-slate-600 md:flex-row md:justify-between">
          <p>Клиника «Здоровое тело», Оренбург, ул. Чкалова, 11</p>
          <p>Регистратура +7 (343) 200-00-00 · время приёма: Оренбург</p>
        </div>
      </footer>
    </div>
  );
}
