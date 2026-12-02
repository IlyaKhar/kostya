import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { applyApiErrors, getErrorMessage } from '../../api/client';
import { patientApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { Badge, Card, EmptyState, PageHeader, Pagination, Skeleton } from '../../components/ui/Card';
import { FormInput, SelectField, TextAreaField } from '../../components/ui/FormInput';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { appointmentSchema, type AppointmentValues } from '../../schemas/forms';
import type { Appointment, DoctorCard, Slot } from '../../types';
import { formatDateTime, todayClinic } from '../../utils/datetime';
import { appointmentStatusLabel } from '../../utils/labels';

export function AppointmentsPage() {
  const toast = useToast();
  const [scope, setScope] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Appointment[]>([]);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [doctors, setDoctors] = useState<DoctorCard[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [closed, setClosed] = useState(false);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const form = useForm<AppointmentValues>({ resolver: zodResolver(appointmentSchema), defaultValues: { notes: '' } });

  const load = () => {
    setLoading(true);
    patientApi
      .appointments({ scope, status: status || undefined, page, limit: 10 })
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
  }, [scope, status, page]);

  useEffect(() => {
    patientApi.doctors().then((response) => setDoctors(response.data.items)).catch(() => setDoctors([]));
  }, []);

  const doctorId = form.watch('doctorId');
  const date = form.watch('date');
  useEffect(() => {
    if (!doctorId || !date) {
      setSlots([]);
      return;
    }
    patientApi
      .slots(doctorId, date)
      .then((response) => {
        setSlots(response.data.slots);
        setClosed(response.data.closed);
        form.setValue('scheduledAt', '');
      })
      .catch((reason) => toast.error(getErrorMessage(reason)));
  }, [doctorId, date]);

  const submit = form.handleSubmit(async (values) => {
    try {
      await patientApi.createAppointment(values);
      toast.success('Заявка отправлена');
      setOpen(false);
      form.reset();
      setPage(1);
      load();
    } catch (reason) {
      applyApiErrors(reason, form.setError, toast.error);
    }
  });

  const cancel = async () => {
    if (!cancelId) return;
    try {
      await patientApi.cancelAppointment(cancelId);
      toast.success('Запись отменена');
      setCancelId(null);
      load();
    } catch (reason) {
      toast.error(getErrorMessage(reason));
    }
  };

  return (
    <div>
      <PageHeader
        title="Записи к врачам"
        subtitle="Будущие и прошедшие приёмы. Новая запись выбирает свободный слот в будни."
        action={<Button onClick={() => setOpen(true)}>Новая запись</Button>}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <label className="text-sm">
          Период
          <select className="mt-1 min-h-11 w-full rounded-xl border border-sky-200 px-3" value={scope} onChange={(event) => { setPage(1); setScope(event.target.value as typeof scope); }}>
            <option value="upcoming">Будущие</option>
            <option value="past">Прошлые</option>
            <option value="all">Все</option>
          </select>
        </label>
        <label className="text-sm">
          Статус
          <select className="mt-1 min-h-11 w-full rounded-xl border border-sky-200 px-3" value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }}>
            <option value="">Любой</option>
            <option value="pending">Ожидает</option>
            <option value="confirmed">Подтверждена</option>
            <option value="completed">Завершена</option>
            <option value="cancelled">Отменена</option>
          </select>
        </label>
      </div>
      {loading ? <Skeleton className="h-48" /> : null}
      {!loading && error ? <EmptyState title="Ошибка загрузки" text={error} /> : null}
      {!loading && !error && items.length === 0 ? <EmptyState title="Записей нет" text="Измените фильтр или создайте новую запись." /> : null}
      <div className="grid gap-3">
        {items.map((item) => (
          <Card key={item.id}>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-semibold text-sky-950">{item.doctor.fullName}</p>
                <p className="text-sm text-slate-600">{item.doctor.specialization}, кабинет {item.doctor.cabinet}</p>
                <p className="mt-1 text-sm">{formatDateTime(item.scheduledAt)}</p>
                {item.notes ? <p className="mt-2 text-sm text-slate-700">{item.notes}</p> : null}
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={item.status === 'confirmed' ? 'green' : item.status === 'cancelled' ? 'rose' : item.status === 'completed' ? 'slate' : 'amber'}>
                  {appointmentStatusLabel[item.status]}
                </Badge>
                {item.status === 'pending' || item.status === 'confirmed' ? (
                  <Button variant="secondary" onClick={() => setCancelId(item.id)}>Отменить</Button>
                ) : null}
              </div>
            </div>
          </Card>
        ))}
      </div>
      <Pagination page={page} total={total} limit={limit} onPage={setPage} />
      {open ? (
        <Modal title="Новая запись" onClose={() => setOpen(false)}>
          <form className="space-y-4" onSubmit={submit} noValidate>
            <SelectField label="Врач" required error={form.formState.errors.doctorId?.message} {...form.register('doctorId')}>
              <option value="">Выберите врача</option>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>{doctor.fullName} · {doctor.specialization}</option>
              ))}
            </SelectField>
            <FormInput label="Дата" type="date" min={todayClinic()} required error={form.formState.errors.date?.message} {...form.register('date')} />
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-sky-950">Время</legend>
              {closed ? <p className="text-sm text-slate-600">В выходные клиника не ведёт приём.</p> : null}
              {!closed && date && slots.length === 0 ? <p className="text-sm text-slate-600">Сначала выберите врача и дату.</p> : null}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map((slot) => (
                  <button
                    key={slot.scheduledAt}
                    type="button"
                    disabled={!slot.available}
                    aria-pressed={form.watch('scheduledAt') === slot.scheduledAt}
                    className={`min-h-11 rounded-xl border text-sm disabled:opacity-40 ${form.watch('scheduledAt') === slot.scheduledAt ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-sky-200 bg-white'}`}
                    onClick={() => form.setValue('scheduledAt', slot.scheduledAt, { shouldValidate: true })}
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
              {form.formState.errors.scheduledAt ? <p role="alert" className="mt-2 text-sm text-rose-700">{form.formState.errors.scheduledAt.message}</p> : null}
            </fieldset>
            <TextAreaField label="Комментарий" error={form.formState.errors.notes?.message} {...form.register('notes')} />
            <Button type="submit" disabled={form.formState.isSubmitting}>Отправить заявку</Button>
          </form>
        </Modal>
      ) : null}
      {cancelId ? (
        <Modal title="Отменить запись?" onClose={() => setCancelId(null)}>
          <p className="text-sm text-slate-600">Запись получит статус «Отменена». Это действие нельзя отменить из кабинета.</p>
          <div className="mt-4 flex gap-2">
            <Button variant="danger" onClick={cancel}>Отменить запись</Button>
            <Button variant="secondary" onClick={() => setCancelId(null)}>Назад</Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
