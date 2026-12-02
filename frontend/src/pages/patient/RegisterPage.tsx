import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { applyApiErrors, setAccessToken } from '../../api/client';
import { authApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { FormInput } from '../../components/ui/FormInput';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { registerSchema, type RegisterValues } from '../../schemas/forms';
import { formatPhone } from '../../utils/phone';

export function RegisterPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const { register, handleSubmit, setError, setValue, formState: { errors } } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values: RegisterValues) => {
    setPending(true);
    try {
      const response = await authApi.register(values);
      setAccessToken(response.data.accessToken);
      setSession(response.data.user, response.data.accessToken);
      toast.success('Аккаунт создан');
      navigate('/dashboard');
    } catch (error) {
      applyApiErrors(error, setError, toast.error);
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-sky-50 px-4 py-10">
      <form className="w-full max-w-lg space-y-4 rounded-3xl bg-white p-6 shadow-sm" onSubmit={handleSubmit(onSubmit)} noValidate>
        <h1 className="text-2xl font-semibold text-sky-950">Регистрация пациента</h1>
        <FormInput label="ФИО" autoComplete="name" required error={errors.fullName?.message} {...register('fullName')} />
        <FormInput label="Email" type="email" autoComplete="email" required error={errors.email?.message} {...register('email')} />
        <FormInput
          label="Телефон"
          inputMode="tel"
          autoComplete="tel"
          required
          hint="Формат +7 (999) 123-45-67"
          error={errors.phone?.message}
          {...register('phone')}
          onChange={(event) => setValue('phone', formatPhone(event.target.value), { shouldValidate: true, shouldDirty: true })}
        />
        <FormInput label="Пароль" type="password" autoComplete="new-password" required hint="Минимум 8 символов, буквы и цифры" error={errors.password?.message} {...register('password')} />
        <FormInput label="Повтор пароля" type="password" autoComplete="new-password" required error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <Button type="submit" disabled={pending} className="w-full">{pending ? 'Создаём…' : 'Создать аккаунт'}</Button>
        <p className="text-sm text-slate-600">Уже есть аккаунт? <Link className="font-medium text-emerald-700" to="/login">Войти</Link></p>
      </form>
    </main>
  );
}
