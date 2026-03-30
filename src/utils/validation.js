const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normalizeText = (value, max = 200) => String(value || '').trim().slice(0, max);

export const normalizeEmail = (value) => normalizeText(value, 120).toLowerCase();

export const validateEmail = (value) => EMAIL_RE.test(normalizeEmail(value));

export const validatePassword = (value) => {
  const password = String(value || '');
  if (password.length < 6) return 'Password must be at least 6 characters.';
  if (password.length > 128) return 'Password is too long.';
  return '';
};

export const validateRequired = (value, fieldName) => {
  if (!normalizeText(value).length) return `${fieldName} is required.`;
  return '';
};
