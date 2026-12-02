import { prisma } from '../lib/prisma';
import { hashPassword } from '../utils/hash';

const ADMIN_EMAIL = 'admin@zdorovoe-telo.ru';

function daysFromNow(days: number, hours: number, minutes = 0) {
  const date = new Date();
  date.setSeconds(0, 0);
  date.setDate(date.getDate() + days);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export async function ensureSeed() {
  const existing = await prisma.user.findUnique({ where: { email: ADMIN_EMAIL }, select: { id: true } });
  if (existing) return { seeded: false };

  const [adminHash, patientHash, doctorHash] = await Promise.all([
    hashPassword('Admin123!'),
    hashPassword('Patient123!'),
    hashPassword('Doctor123!'),
  ]);

  await prisma.$transaction(async (tx) => {
    const admin = await tx.user.create({
      data: {
        email: ADMIN_EMAIL,
        passwordHash: adminHash,
        fullName: 'Иван Админов',
        phone: '+7 (343) 200-00-01',
        role: 'admin',
      },
    });
    const maria = await tx.user.create({
      data: {
        email: 'patient@example.com',
        passwordHash: patientHash,
        fullName: 'Мария Соколова',
        phone: '+7 (900) 123-45-67',
        role: 'patient',
      },
    });
    const petr = await tx.user.create({
      data: {
        email: 'patient2@example.com',
        passwordHash: patientHash,
        fullName: 'Пётр Волков',
        phone: '+7 (912) 555-01-22',
        role: 'patient',
      },
    });
    const petrovaUser = await tx.user.create({
      data: {
        email: 'doctor.petrova@zdorovoe-telo.ru',
        passwordHash: doctorHash,
        fullName: 'Анна Петрова',
        phone: '+7 (343) 200-10-01',
        role: 'doctor',
      },
    });
    const ivanovUser = await tx.user.create({
      data: {
        email: 'doctor.ivanov@zdorovoe-telo.ru',
        passwordHash: doctorHash,
        fullName: 'Сергей Иванов',
        phone: '+7 (343) 200-10-02',
        role: 'doctor',
      },
    });
    const kuzUser = await tx.user.create({
      data: {
        email: 'doctor.kuznetsova@zdorovoe-telo.ru',
        passwordHash: doctorHash,
        fullName: 'Елена Кузнецова',
        phone: '+7 (343) 200-10-03',
        role: 'doctor',
      },
    });

    const therapist = await tx.doctor.create({
      data: {
        userId: petrovaUser.id,
        specialization: 'Терапевт',
        cabinet: '101',
        bio: 'Врач-терапевт. Приём по будням с 09:00 до 17:00. Профилактика, ОРВИ, диспансеризация.',
      },
    });
    const cardio = await tx.doctor.create({
      data: {
        userId: ivanovUser.id,
        specialization: 'Кардиолог',
        cabinet: '205',
        bio: 'Кардиолог. Диагностика давления, ЭКГ, наблюдение пациентов с факторами риска.',
      },
    });
    const endo = await tx.doctor.create({
      data: {
        userId: kuzUser.id,
        specialization: 'Эндокринолог',
        cabinet: '310',
        bio: 'Эндокринолог. Щитовидная железа, углеводный обмен, разбор лабораторных анализов.',
      },
    });

    const pastTherapy = await tx.appointment.create({
      data: {
        patientId: maria.id,
        doctorId: therapist.id,
        scheduledAt: daysFromNow(-14, 10, 0),
        status: 'completed',
        notes: 'Профилактический осмотр',
      },
    });
    const pastCardio = await tx.appointment.create({
      data: {
        patientId: maria.id,
        doctorId: cardio.id,
        scheduledAt: daysFromNow(-4, 12, 30),
        status: 'completed',
        notes: 'Жалобы на учащённое сердцебиение после нагрузки',
      },
    });
    await tx.appointment.create({
      data: {
        patientId: maria.id,
        doctorId: endo.id,
        scheduledAt: daysFromNow(3, 11, 0),
        status: 'confirmed',
        notes: 'Контроль анализов щитовидной железы',
      },
    });
    await tx.appointment.create({
      data: {
        patientId: maria.id,
        doctorId: therapist.id,
        scheduledAt: daysFromNow(8, 15, 30),
        status: 'pending',
        notes: 'Повторная консультация',
      },
    });
    await tx.appointment.create({
      data: {
        patientId: maria.id,
        doctorId: cardio.id,
        scheduledAt: daysFromNow(-1, 9, 30),
        status: 'cancelled',
        notes: 'Пациент предупредил, что не сможет прийти',
      },
    });
    await tx.appointment.create({
      data: {
        patientId: petr.id,
        doctorId: therapist.id,
        scheduledAt: daysFromNow(1, 16, 0),
        status: 'pending',
        notes: 'Первичный приём',
      },
    });

    const record1 = await tx.medicalRecord.create({
      data: {
        patientId: maria.id,
        doctorId: therapist.id,
        appointmentId: pastTherapy.id,
        diagnosis: 'Здоров. Рекомендовано ежегодное обследование.',
        prescription: 'Режим сна, ходьба 30 минут в день, контроль давления дома.',
        recordDate: pastTherapy.scheduledAt,
        attachmentsUrl: 'https://example.com/reports/checkup-maria.pdf',
      },
    });
    const record2 = await tx.medicalRecord.create({
      data: {
        patientId: maria.id,
        doctorId: cardio.id,
        appointmentId: pastCardio.id,
        diagnosis: 'Синусовая тахикардия на фоне нагрузки. Данных за ишемию нет.',
        prescription: 'ЭКГ в динамике, ограничить кофе, повторный приём через месяц.',
        recordDate: pastCardio.scheduledAt,
      },
    });

    await tx.testResult.createMany({
      data: [
        {
          patientId: maria.id,
          recordId: record1.id,
          testName: 'Глюкоза',
          resultValue: '5.1 ммоль/л',
          referenceRange: '3.9–6.1',
          resultDate: daysFromNow(-13, 9, 0),
          status: 'ready',
        },
        {
          patientId: maria.id,
          recordId: record1.id,
          testName: 'Гемоглобин',
          resultValue: '132 г/л',
          referenceRange: '120–150',
          resultDate: daysFromNow(-13, 9, 0),
          status: 'ready',
        },
        {
          patientId: maria.id,
          recordId: record2.id,
          testName: 'Холестерин общий',
          resultValue: '6.2 ммоль/л',
          referenceRange: '< 5.2',
          resultDate: daysFromNow(-3, 8, 30),
          status: 'ready',
        },
        {
          patientId: maria.id,
          recordId: null,
          testName: 'ТТГ',
          resultValue: 'в работе',
          referenceRange: '0.4–4.0 мМЕ/л',
          resultDate: daysFromNow(-1, 11, 0),
          status: 'processing',
        },
        {
          patientId: petr.id,
          recordId: null,
          testName: 'Витамин D',
          resultValue: 'в работе',
          referenceRange: '30–100 нг/мл',
          resultDate: daysFromNow(0, 10, 0),
          status: 'processing',
        },
      ],
    });

    await tx.notification.createMany({
      data: [
        {
          userId: maria.id,
          title: 'Напоминание о приёме',
          body: 'Подтверждён приём у эндокринолога. Возьмите предыдущие анализы.',
          isRead: false,
        },
        {
          userId: maria.id,
          title: 'Результат анализа готов',
          body: 'Холестерин общий: 6.2 ммоль/л. Обсудите результат на следующем приёме.',
          isRead: false,
        },
        {
          userId: maria.id,
          title: 'Добро пожаловать',
          body: 'Кабинет пациента клиники «Здоровое тело» готов к работе.',
          isRead: true,
        },
        {
          userId: petr.id,
          title: 'Заявка принята',
          body: 'Ваша запись к терапевту ожидает подтверждения регистратуры.',
          isRead: false,
        },
        {
          userId: admin.id,
          title: 'Панель администратора',
          body: 'В системе есть неподтверждённые записи пациентов.',
          isRead: false,
        },
        {
          userId: petrovaUser.id,
          title: 'Расписание на неделю',
          body: 'Проверьте новые заявки в кабинете врача.',
          isRead: true,
        },
      ],
    });
  }, { timeout: 20000 });

  return { seeded: true };
}
