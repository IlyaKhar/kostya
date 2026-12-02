import { useEffect, useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { doctorApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { Badge, Card, EmptyState, PageHeader, Skeleton } from '../../components/ui/Card';
import { FormInput, SelectField, TextAreaField } from '../../components/ui/FormInput';
import { useToast } from '../../context/ToastContext';
import type { Appointment, AppointmentStatus } from '../../types';
import { formatDateTime, todayClinic } from '../../utils/datetime';
import { appointmentStatusLabel } from '../../utils/labels';

const nextStatus: Partial<Record<AppointmentStatus, Array<'confirmed' | 'completed' | 'cancelled'>>> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
};

export function DoctorHomePage() {
  const toast = useToast();
  const [items, setItems] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [recordFor, setRecordFor] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [prescription, setPrescription] = useState('');
  const [patientId, setPatientId] = useState('');
  const [testName, setTestName] = useState('');
  const [resultValue, setResultValue] = useState('');
  const [referenceRange, setReferenceRange] = useState('');
  const [resultDate, setResultDate] = useState(todayClinic());
  const [resultStatus, setResultStatus] = useState('processing');

  const load = () => {
    setLoading(true);
    doctorApi
      .appointments()
      .then((response) => {
        setItems(response.data.items);
        setError('');
        if (!patientId && response.data.items[0]?.patient) setPatientId(response.data.items[0].patient.id);
      })
      .catch((reason) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const changeStatus = async (id: string, status: string) => {
    try {
      await doctorApi.status(id, status);
      toast.success('Статус обновлён, пациент получит уведомление');
      load();
    } catch (reason) {
      toast.error(getErrorMessage(reason));
    }
  };

  const saveRecord = async () => {
    if (!recordFor || diagnosis.trim().length < 2 || prescription.trim().length < 2) {
      toast.error('Выберите приём и заполните диагноз с назначениями');
      return;
    }
    try {
      await doctorApi.record({ appointmentId: recordFor, diagnosis, prescription });
      toast.success('Медкарта сохранена');
      setDiagnosis('');
      setPrescription('');
      load();
    } catch (reason) {
      toast.error(getErrorMessage(reason));
    }
  };

  const saveResult = async () => {
    if (!patientId || testName.trim().length < 2) {
      toast.error('Выберите пациента и укажите анализ');
      return;
    }
    try {
      await doctorApi.result({ patientId, testName, resultValue, referenceRange, resultDate, status: resultStatus });
      toast.success('Результат добавлен');
      setTestName('');
      setResultValue('');
    } catch (reason) {
      toast.error(getErrorMessage(reason));
    }
  };

  const patients = Array.from(new Map(items.filter((item) => item.patient).map((item) => [item.patient!.id, item.patient!])).values());

  return (
    <div>
      <PageHeader title="Кабинет врача" subtitle="Подтверждайте записи, завершайте приём и добавляйте заключения." />
      {loading ? <Skeleton className="h-40" /> : null}
      {!loading && error ? <EmptyState title="Не удалось загрузить расписание" text={error} /> : null}
      <div className="grid gap-3">
        {items.map((item) => (
          <Card key={item.id}>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="font-semibold">{item.patient?.fullName}</p>
                <p className="text-sm text-slate-600">{formatDateTime(item.scheduledAt)}</p>
                {item.notes ? <p className="mt-1 text-sm">{item.notes}</p> : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={item.status === 'confirmed' ? 'green' : item.status === 'cancelled' ? 'rose' : 'amber'}>{appointmentStatusLabel[item.status]}</Badge>
                {(nextStatus[item.status] ?? []).map((status) => (
                  <Button key={status} variant={status === 'cancelled' ? 'danger' : 'secondary'} onClick={() => changeStatus(item.id, status)}>
                    {status === 'confirmed' ? 'Подтвердить' : status === 'completed' ? 'Завершить' : 'Отменить'}
                  </Button>
                ))}
              </div>
            </div>
          </Card>
        ))}
      </div>
      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-lg font-semibold">Медкарта по приёму</h2>
          <div className="space-y-3">
            <SelectField label="Приём" value={recordFor} onChange={(event) => setRecordFor(event.target.value)}>
              <option value="">Выберите приём</option>
              {items.filter((item) => item.status !== 'cancelled').map((item) => (
                <option key={item.id} value={item.id}>{item.patient?.fullName} · {formatDateTime(item.scheduledAt)}</option>
              ))}
            </SelectField>
            <TextAreaField label="Диагноз" value={diagnosis} onChange={(event) => setDiagnosis(event.target.value)} />
            <TextAreaField label="Назначения" value={prescription} onChange={(event) => setPrescription(event.target.value)} />
            <Button onClick={saveRecord}>Сохранить карту</Button>
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 text-lg font-semibold">Результат анализа</h2>
          <div className="space-y-3">
            <SelectField label="Пациент" value={patientId} onChange={(event) => setPatientId(event.target.value)}>
              <option value="">Выберите пациента</option>
              {patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.fullName}</option>)}
            </SelectField>
            <FormInput label="Анализ" value={testName} onChange={(event) => setTestName(event.target.value)} />
            <FormInput label="Результат" value={resultValue} onChange={(event) => setResultValue(event.target.value)} />
            <FormInput label="Референс" value={referenceRange} onChange={(event) => setReferenceRange(event.target.value)} />
            <FormInput label="Дата" type="date" value={resultDate} onChange={(event) => setResultDate(event.target.value)} />
            <SelectField label="Статус" value={resultStatus} onChange={(event) => setResultStatus(event.target.value)}>
              <option value="processing">В работе</option>
              <option value="ready">Готов</option>
            </SelectField>
            <Button onClick={saveResult}>Добавить результат</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
