import crashlytics from '@react-native-firebase/crashlytics';

const toError = (error) => {
  if (error instanceof Error) return error;
  return new Error(typeof error === 'string' ? error : 'Unknown error');
};

export async function setCrashUser(userId) {
  try {
    await crashlytics().setUserId(userId ? String(userId) : '');
  } catch {
    // no-op
  }
}

export async function logCrashMessage(message) {
  try {
    if (!message) return;
    crashlytics().log(String(message));
  } catch {
    // no-op
  }
}

export async function recordError(error, context = {}) {
  try {
    const err = toError(error);
    const keys = Object.entries(context || {});
    keys.forEach(([key, value]) => {
      const normalizedKey = String(key || '').slice(0, 40);
      if (!normalizedKey) return;
      crashlytics().setAttribute(normalizedKey, String(value).slice(0, 120));
    });

    crashlytics().recordError(err);
  } catch {
    // no-op
  }
}
