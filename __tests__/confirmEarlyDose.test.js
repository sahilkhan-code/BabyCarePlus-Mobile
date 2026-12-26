import { Alert } from 'react-native';
import { confirmEarlyDose } from '../src/utils/confirmEarlyDose';

const future = { status: 'UPCOMING', scheduledAt: new Date(2026, 11, 30, 8).toISOString() };
beforeEach(() => {
  jest.spyOn(Date, 'now').mockReturnValue(new Date(2026, 11, 26, 10).getTime());
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

test('future dose prompts with the exact child, medicine and local date before accepting', async () => {
  const pending = confirmEarlyDose(future, 'TAKEN', 'Test medicine', 'Test child');
  const [, message, buttons] = Alert.alert.mock.calls[0];
  expect(message).toContain('Test medicine for Test child');
  expect(message).toContain('30 Dec 2026, 8:00 AM');
  expect(buttons[1].text).toBe('Mark taken');
  buttons[1].onPress();
  await expect(pending).resolves.toBe(true);
});

test('cancelling or dismissing leaves the future dose unchanged', async () => {
  const skip = confirmEarlyDose(future, 'SKIPPED');
  Alert.alert.mock.calls[0][2][0].onPress();
  await expect(skip).resolves.toBe(false);
  const taken = confirmEarlyDose(future, 'TAKEN');
  Alert.alert.mock.calls[1][3].onDismiss();
  await expect(taken).resolves.toBe(false);
});

test('due doses and notes do not prompt, an invalid time cannot be confirmed', () => {
  expect(confirmEarlyDose({ scheduledAt: new Date(Date.now()).toISOString() }, 'TAKEN')).toBe(true);
  expect(confirmEarlyDose(future, undefined)).toBe(true);
  expect(Alert.alert).not.toHaveBeenCalled();
  expect(confirmEarlyDose({ scheduledAt: 'invalid' }, 'TAKEN')).toBe(false);
  expect(Alert.alert).toHaveBeenCalledTimes(1);
});
