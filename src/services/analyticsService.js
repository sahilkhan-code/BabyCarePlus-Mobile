import analytics from '@react-native-firebase/analytics';

const MAX_STRING_LEN = 80;

const sanitizeValue = (value) => {
  if (value == null) return undefined;
  if (typeof value === 'boolean' || typeof value === 'number') return value;
  return String(value).slice(0, MAX_STRING_LEN);
};

const sanitizeParams = (params = {}) => {
  const safe = {};
  Object.entries(params).forEach(([key, value]) => {
    const normalizedKey = String(key || '').replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 40);
    if (!normalizedKey) return;
    const normalizedValue = sanitizeValue(value);
    if (normalizedValue !== undefined) {
      safe[normalizedKey] = normalizedValue;
    }
  });
  return safe;
};

export async function trackEvent(name, params = {}) {
  try {
    if (!name) return;
    const safeName = String(name)
      .replace(/[^a-zA-Z0-9_]/g, '_')
      .slice(0, 40)
      .toLowerCase();

    if (!safeName) return;
    await analytics().logEvent(safeName, sanitizeParams(params));
  } catch {
    // Prevent analytics failures from breaking UX.
  }
}

export async function trackScreenView(screenName) {
  try {
    if (!screenName) return;
    await analytics().logScreenView({
      screen_name: String(screenName).slice(0, 40),
      screen_class: String(screenName).slice(0, 40),
    });
  } catch {
    // Prevent analytics failures from breaking UX.
  }
}

export async function setAnalyticsUser(userId) {
  try {
    await analytics().setUserId(userId ? String(userId) : null);
  } catch {
    // no-op
  }
}

export const analyticsEvents = {
  loginSuccess: (method = 'email') => trackEvent('login_success', { method }),
  loginFailed: (reason = 'unknown') => trackEvent('login_failed', { reason }),
  registerSuccess: () => trackEvent('register_success'),
  registerFailed: (reason = 'unknown') => trackEvent('register_failed', { reason }),
  apiMutation: ({ action, entity, status, queued = false }) =>
    trackEvent('api_mutation', { action, entity, status, queued }),
};
