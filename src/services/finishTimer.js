import { showAlert } from '../context/AlertContext';

export async function finishTimer(module, api, sessionId, childId, discard = false) {
  try {
    const current = await module.getCurrentTimer();
    if (!sessionId || !current?.running || current.sessionId !== sessionId) {
      showAlert({ title: 'Timer changed', message: 'Reopen the tracker to check the active session.' });
      return false;
    }
    const result = discard
      ? await api.discard(sessionId, childId)
      : await api.stop({ sessionId, childId, durationSec: current.seconds });
    if (!result.success) {
      showAlert({ title: 'Timer still running', message: result.error || 'Please retry.' });
      return false;
    }
    const latest = await module.getCurrentTimer();
    if (latest.sessionId !== sessionId) return false;
    module.stop();
    return true;
  } catch {
    showAlert({ title: 'Unable to confirm timer', message: 'Check History before trying again.' });
    return false;
  }
}
