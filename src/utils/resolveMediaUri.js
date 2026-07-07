import { BASE_URL } from './constants';

export default function resolveMediaUri(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${BASE_URL}${raw}`;
}
