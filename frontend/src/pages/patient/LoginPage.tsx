import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/endpoints';
import { applyApiErrors } from '../../api/client';
import { Button } from '../../components/ui/Button';
import { FormInput } from '../../components/ui/FormInput';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { loginSchema, type LoginValues } from '../../schemas/forms';
import { homePath } from '../../utils/labels';

export function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const { register, handleSubmit, setError, formState: { errors } } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginValues) => {
    setPending(true);
    try {
      const response = await authApi.login(values);
      setSession(response.data.user, response.data.accessToken);
      toast.success('Вы вошли в кабинет');
      navigate(homePath(response.data.user.role));
    } catch (error) {
      applyApiErrors(error, setError, toast.error);
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden bg-gradient-to-br from-sky-700 to-emerald-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <p className="text-lg font-semibold">Здоровое тело</p>
        <div>
          <h1 className="text-4xl font-semibold">Личный кабинет пациента</h1>
          <p className="mt-4 max-w-md text-sky-50">Запись к врачу, история приёмов, результаты анализов и уведомления клиники в одном месте.</p>
        </div>
        <p className="text-sm text-sky-100">Екатеринбург · частная клиника</p>
      </section>
      <section className="flex items-center justify-center px-4 py-10">
        <form className="w-full max-w-md space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <h1 className="text-3xl font-semibold text-sky-950 lg:hidden">Здоровое тело</h1>
          <h2 className="text-2xl font-semibold text-sky-950">Вход</h2>
          <FormInput label="Email" type="email" autoComplete="email" required error={errors.email?.message} {...register('email')} />
          <FormInput label="Пароль" type="password" autoComplete="current-password" required error={errors.password?.message} {...register('password')} />
          <Button type="submit" disabled={pending} className="w-full">{pending ? 'Входим…' : 'Войти'}</Button>
          <p className="text-sm text-slate-600">
            Нет аккаунта? <Link className="font-medium text-emerald-700" to="/register">Зарегистрироваться</Link>
          </p>
        </form>
      </section>
    </main>
  );
}
