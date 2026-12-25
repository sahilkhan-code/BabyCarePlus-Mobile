import moment from 'moment';
/**
 * Smart date formatter for dashboard & lists
 *
 * @param {string | Date} date - ISO string or Date
 * @param {'past' | 'future'} type
 * @returns string
 */
export const timeAgo = (date, type = 'past') => {
  if (!date) return '-';

  const d = new Date(date);
  const today = new Date();

  if (!Number.isFinite(d.getTime())) return '-';
  const days = moment(today).startOf('day').diff(moment(d).startOf('day'), 'days');
  const diffDays = type === 'past' ? days : -days;

  /* ---------- TODAY ---------- */
  if (diffDays === 0) return 'Today';

  /* ---------- PAST ---------- */
  if (type === 'past') {
    if (diffDays === 1) return 'Yesterday';
    if (diffDays > 1 && diffDays <= 7)
      return `${diffDays} days ago`;
  }

  /* ---------- FUTURE ---------- */
  if (type === 'future') {
    if (diffDays > 0 && diffDays <= 7)
      return `In ${diffDays} days`;
  }

  /* ---------- FALLBACK DATE ---------- */
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  });
};
