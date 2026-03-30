import { normalizeEmail, normalizeText, validateEmail, validatePassword, validateRequired } from '../src/utils/validation';

describe('validation utils', () => {
  it('normalizes emails', () => {
    expect(normalizeEmail('  USER@Example.COM  ')).toBe('user@example.com');
  });

  it('validates emails', () => {
    expect(validateEmail('a@b.com')).toBe(true);
    expect(validateEmail('bad-email')).toBe(false);
  });

  it('validates passwords', () => {
    expect(validatePassword('12345')).toContain('at least');
    expect(validatePassword('123456')).toBe('');
  });

  it('validates required values', () => {
    expect(validateRequired('  ', 'Name')).toBe('Name is required.');
    expect(validateRequired('ok', 'Name')).toBe('');
  });

  it('normalizes text safely', () => {
    expect(normalizeText('  hello  ', 10)).toBe('hello');
  });
});
