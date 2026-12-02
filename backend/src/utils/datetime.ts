import { CLINIC_OFFSET_MINUTES, SLOT_TIMES } from '../config/env';
import { HttpError } from './httpError';

const OFFSET_MS = CLINIC_OFFSET_MINUTES * 60 * 1000;

export function clinicDateFromParts(year: number, month: number, day: number, hours: number, minutes: number) {
  return new Date(Date.UTC(year, month - 1, day, hours, minutes) - OFFSET_MS);
}

export function clinicWeekday(dateStr: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return -1;
  const instant = clinicDateFromParts(Number(match[1]), Number(match[2]), Number(match[3]), 0, 0);
  return new Date(instant.getTime() + OFFSET_MS).getUTCDay();
}

export function slotDate(dateStr: string, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match || Number.isNaN(hours) || Number.isNaN(minutes)) {
    throw new HttpError(400, 'Некорректная дата', null, { date: 'Формат даты: ГГГГ-ММ-ДД' });
  }
  return clinicDateFromParts(Number(match[1]), Number(match[2]), Number(match[3]), hours, minutes);
}

export function parseDateInput(value: string, field: string): Date {
  if (/[zZ]$|[+-]\d{2}:\d{2}$/.test(value)) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new HttpError(400, 'Некорректная дата', null, { [field]: 'Укажите дату и время' });
    }
    return date;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(value);
  if (!match) {
    throw new HttpError(400, 'Некорректная дата', null, { [field]: 'Укажите дату и время' });
  }
  return clinicDateFromParts(Number(match[1]), Number(match[2]), Number(match[3]), Number(match[4]), Number(match[5]));
}

export function isSlotTime(time: string) {
  return SLOT_TIMES.includes(time);
}

export { SLOT_TIMES };
