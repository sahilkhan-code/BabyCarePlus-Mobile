import { parseDateOfBirth } from './parseDateOfBirth';

export function calculateAgeInMonths(dateOfBirth, measuredAt) {
  const calendarDate = value => typeof value === 'string' ? value.slice(0, 10) : value;
  const dob = parseDateOfBirth(calendarDate(dateOfBirth));
  const now = parseDateOfBirth(calendarDate(measuredAt));
  if (!dob || !now || now < dob) return null;

  let months =
    (now.getFullYear() - dob.getFullYear()) * 12 +
    (now.getMonth() - dob.getMonth());

  // adjust if current day is before birth day
  if (now.getDate() < dob.getDate()) {
    months -= 1;
  }

  return Math.max(months, 0);
}
