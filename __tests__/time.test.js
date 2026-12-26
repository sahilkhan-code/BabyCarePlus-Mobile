import { formatNextDose, getStatusLabel } from '../src/utils/medicineTimeUtils';
import { futureReminderTime } from '../src/services/reminderNotificationService';

afterEach(() => jest.restoreAllMocks());

test('a reminder 30 seconds away retains its selected time', () => {
  jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-25T18:44:30Z'));
  expect(futureReminderTime('2026-12-26T00:15:00+05:30')).toBe('2026-12-25T18:45:00.000Z');
});

test('past, current and invalid times never become new reminders', () => {
  jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-25T18:44:30Z'));
  for (const value of ['2026-12-25T18:44:00Z', '2026-12-25T18:44:30Z', 'invalid']) {
    expect(futureReminderTime(value)).toBeNull();
  }
});

test('next dose includes the local day even when the UTC date differs', () => {
  const local = new Date(2026, 11, 27, 0, 15);
  expect(formatNextDose(local.toISOString())).toBe('27 Dec\n12:15 AM');
  expect(formatNextDose(null)).toBe('-');
  expect(formatNextDose('invalid')).toBe('-');
});

test('pending covers both future and still unlogged doses without changing final labels', () => {
  expect(getStatusLabel('UPCOMING')).toBe('Pending');
  expect(getStatusLabel('MISSED')).toBe('Missed');
  expect(getStatusLabel('TAKEN')).toBe('Taken');
  expect(getStatusLabel('SKIPPED')).toBe('Skipped');
});
