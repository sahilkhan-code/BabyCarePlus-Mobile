import moment from 'moment';
import { parseDateOfBirth } from './parseDateOfBirth';

export default function calculateAgeText(dateOfBirth) {
  if (!dateOfBirth) return '';

  const dob = parseDateOfBirth(dateOfBirth);
  if (!dob) return '';
  const now = moment().startOf('day');
  const birth = moment(dob).startOf('day');
  if (now.isBefore(birth)) return '';
  const wholeMonths = now.diff(birth, 'months');
  const years = Math.floor(wholeMonths / 12);
  const months = wholeMonths % 12;
  const days = now.diff(birth.add(wholeMonths, 'months'), 'days');

  if (years > 0) return `${years}y ${months}m`;
  if (months > 0) return `${months}m ${days}d`;
  return `${days} days`;
}
