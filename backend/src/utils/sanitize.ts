import { HttpError } from './httpError';

export function sanitizePlain(value: string, multiline = false): string {
  const noTags = value.replace(/<[^>]*>/g, '').replace(/[<>]/g, '');
  if (multiline) {
    return noTags.replace(/\r\n/g, '\n').trim();
  }
  return noTags.replace(/\s+/g, ' ').trim();
}

export function sanitizeUrl(value: string | null | undefined, field = 'attachmentsUrl'): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new HttpError(400, 'Некорректная ссылка', null, { [field]: 'Укажите корректный http(s) адрес' });
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new HttpError(400, 'Некорректная ссылка', null, { [field]: 'Допустимы только ссылки http и https' });
  }
  return url.toString();
}
