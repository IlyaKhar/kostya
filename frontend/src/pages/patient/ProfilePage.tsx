import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { applyApiErrors, getAccessToken } from '../../api/client';
import { patientApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { Card, PageHeader } from '../../components/ui/Card';
import { FormInput } from '../../components/ui/FormInput';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { passwordChangeSchema, profileSchema, type PasswordValues, type ProfileValues } from '../../schemas/forms';
import { formatPhone } from '../../utils/phone';

export function ProfilePage() {
  const { user, setSession } = useAuth();
  const toast = useToast();
  const profile = useForm<ProfileValues>({ resolver: zodResolver(profileSchema) });
  const password = useForm<PasswordValues>({ resolver: zodResolver(passwordChangeSchema) });

  useEffect(() => {
    if (user) profile.reset({ fullName: user.fullName, phone: user.phone ?? '' });
  }, [user]);

  const saveProfile = profile.handleSubmit(async (values) => {
    try {
      const response = await patientApi.updateProfile(values);
      setSession(response.data.user, getAccessToken() ?? '');
      toast.success('Профиль обновлён');
    } catch (error) {
      applyApiErrors(error, profile.setError, toast.error);
    }
  });

  const savePassword = password.handleSubmit(async (values) => {
    try {
      const response = await patientApi.changePassword(values);
      setSession(response.data.user, response.data.accessToken);
      password.reset();
      toast.success('Пароль изменён');
    } catch (error) {
      applyApiErrors(error, password.setError, toast.error);
    }
  });

  return (
    <div>
      <PageHeader title="Профиль" subtitle={user?.email} />
      <Card className="mb-4 flex flex-col items-center gap-3 py-6 text-center">
        <img
          src="/monkey.svg"
          alt="Фото профиля: улыбающаяся обезьяна"
          className="h-44 w-44 rounded-full border-4 border-amber-200 object-cover shadow-md"
        />
        <p className="text-sm font-medium text-sky-950">Официальное фото пациента</p>
        <p className="text-xs text-slate-500">Снимок утверждён клиникой и замене не подлежит</p>
      </Card>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Личные данные</h2>
          <form className="space-y-4" onSubmit={saveProfile} noValidate>
            <FormInput label="ФИО" required error={profile.formState.errors.fullName?.message} {...profile.register('fullName')} />
            <FormInput
              label="Телефон"
              required
              inputMode="tel"
              hint="Формат +7 (999) 123-45-67"
              error={profile.formState.errors.phone?.message}
              {...profile.register('phone')}
              onChange={(event) => profile.setValue('phone', formatPhone(event.target.value), { shouldValidate: true })}
            />
            <Button type="submit" disabled={profile.formState.isSubmitting}>Сохранить</Button>
          </form>
        </Card>
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Смена пароля</h2>
          <form className="space-y-4" onSubmit={savePassword} noValidate>
            <FormInput label="Текущий пароль" type="password" autoComplete="current-password" required error={password.formState.errors.currentPassword?.message} {...password.register('currentPassword')} />
            <FormInput label="Новый пароль" type="password" autoComplete="new-password" required error={password.formState.errors.newPassword?.message} {...password.register('newPassword')} />
            <FormInput label="Повтор нового пароля" type="password" autoComplete="new-password" required error={password.formState.errors.confirmPassword?.message} {...password.register('confirmPassword')} />
            <Button type="submit" disabled={password.formState.isSubmitting}>Обновить пароль</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
