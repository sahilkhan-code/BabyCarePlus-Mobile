import API from '../api';

const toParts = (version) =>
  String(version || '0.0.0')
    .split('.')
    .map((v) => Number(v) || 0);

const compareVersions = (current, target) => {
  const a = toParts(current);
  const b = toParts(target);
  const len = Math.max(a.length, b.length);

  for (let i = 0; i < len; i += 1) {
    const av = a[i] || 0;
    const bv = b[i] || 0;
    if (av > bv) return 1;
    if (av < bv) return -1;
  }
  return 0;
};

export async function getVersionControlConfig() {
  const res = await API.app.version();
  if (res.success && res.data) {
    // Support both shapes:
    // 1) { success: true, data: { enabled, ... } }
    // 2) { success: true, data: { success: true, data: { enabled, ... } } }
    const payload = res.data?.data && typeof res.data.data === 'object'
      ? res.data.data
      : res.data;
    return payload || { enabled: false };
  }
  return { enabled: false };
}

export async function checkVersionUpdate(currentVersion) {
  const cfg = await getVersionControlConfig();
  if (!cfg?.enabled) return { shouldShow: false };

  const needsUpdate = compareVersions(currentVersion, cfg.latestVersion) < 0;
  if (!needsUpdate) return { shouldShow: false };

  const isForce =
    cfg.mode === 'force' ||
    compareVersions(currentVersion, cfg.minSupportedVersion) < 0;

  return {
    shouldShow: true,
    isForce,
    playStoreUrl: cfg.playStoreUrl,
    title: isForce ? cfg.forceTitle : cfg.title,
    message: isForce ? cfg.forceMessage : cfg.message,
  };
}
