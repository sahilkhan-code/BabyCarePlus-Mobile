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

  // Normalize both to midnight to avoid timezone issues
  d.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  const dayMs = 1000 * 60 * 60 * 24;
  const diffDays =
    type === 'past'
      ? Math.floor((today - d) / dayMs)
      : Math.floor((d - today) / dayMs);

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
