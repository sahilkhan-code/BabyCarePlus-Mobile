import { parseDateOfBirth } from './parseDateOfBirth';

export default function calculateAgeText(dateOfBirth) {
  if (!dateOfBirth) return '';

  const dob = parseDateOfBirth(dateOfBirth);
  if (!dob) return '';
  const now = new Date();

  let years = now.getFullYear() - dob.getFullYear();
  let months = now.getMonth() - dob.getMonth();
  let days = now.getDate() - dob.getDate();

  if (days < 0) {
    months--;
    const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    days += prevMonth.getDate();
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  if (years > 0) return `${years}y ${months}m`;
  if (months > 0) return `${months}m ${days}d`;
  return `${days} days`;
}
