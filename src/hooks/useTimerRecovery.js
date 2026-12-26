import { useContext, useEffect, useRef, useState } from 'react';
import { AppState, NativeModules } from 'react-native';
import EncryptedStorage from 'react-native-encrypted-storage';
import { AuthContext } from '../context/AuthContext';
import { canEditChildData } from '../utils/childPermissions';

export function validSnapshot(data, feeding) {
  const duration = value => Number.isInteger(value) && value >= 0 && value <= 2147483647;
  return !!data && duration(data.sessionId) && data.sessionId > 0 && duration(data.seconds) &&
    (!feeding || (['LEFT', 'RIGHT'].includes(data.side) && duration(data.left) &&
      duration(data.right) && data.left + data.right === data.seconds));
}

// There is one Android service per timer type. Never assign it to another child.
export default function useTimerRecovery(kind, state) {
  const { user, activeChild, appLockEnabled, isUnlocked } = useContext(AuthContext);
  const { sessionId, childId, paused, setChildId, setSessionId, setRunning, setPaused,
    setSeconds, setStartEpochMs, setPausedAtMs, setPausedDurationMs } = state;
  const feeding = kind === 'Feeding';
  const timer = NativeModules[kind + 'Module'];
  const key = user?.id && 'timer-' + kind + '-' + user.id;
  const selected = canEditChildData(activeChild) && (!appLockEnabled || isUnlocked) && activeChild?.id;
  const previous = useRef(null);
  const [recovered, setRecovered] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [failed, setFailed] = useState(false);
  const capture = useRef(null);

  useEffect(() => {
    const old = previous.current;
    previous.current = sessionId && { key, sessionId };
    if (old && old.key !== key) {
      previous.current = null;
      setRecovered(false);
      setBlocked(false);
      setFailed(false);
      timer?.stop();
      setRunning(false);
      setSessionId(null);
      setChildId(null);
      setPaused(false);
      return;
    }
    if (!key || !timer) return;
    if (old && !sessionId) {
      // A confirmed save or discard clears the context.
      setRecovered(false);
      setFailed(false);
      EncryptedStorage.removeItem(key).catch(() => setFailed(true));
      return;
    }
    let active = true;
    if (!paused) setRecovered(false);
    let interval;
    let listener;
    let initial;
    if (sessionId && childId) {
      const checkpoint = async snapshot => {
        try {
          const data = snapshot || await timer.getCurrentTimer();
          if (!active || !data?.running || data.sessionId !== sessionId || !validSnapshot(data, feeding)) return;
          await EncryptedStorage.setItem(key, JSON.stringify({ ...data, childId }));
          if (active) setFailed(false);
        } catch {
          if (active) setFailed(true);
        }
      };
      capture.current = checkpoint;
      checkpoint();
      // Android starts the foreground service asynchronously.
      if (!paused) {
        initial = setTimeout(checkpoint, 300);
        interval = setInterval(checkpoint, 5000);
        listener = AppState.addEventListener('change', status => {
          if (status !== 'active') checkpoint();
        });
      }
    } else if (!sessionId && selected && !old) {
      let restoring = false;
      const restore = async () => {
        if (restoring || AppState.currentState !== 'active') return;
        restoring = true;
        try {
          const raw = await EncryptedStorage.getItem(key);
          if (!active) return;
          if (!raw) { setBlocked(false); return; }
          const data = JSON.parse(raw);
          if (!validSnapshot(data, feeding)) throw new Error('Invalid timer');
          setBlocked(data.childId !== selected);
          if (data.childId !== selected) return;
          const live = await timer.getCurrentTimer();
          if (!active || AppState.currentState !== 'active') return;
          if (live.running && live.sessionId !== data.sessionId) return;
          if (!live.running) {
            const other = data.side === 'LEFT' ? data.right : data.left;
            if (feeding) timer.restore(data.sessionId, data.seconds, data.side, other, data.reminder || 0);
            else timer.restore(data.sessionId, data.seconds);
          }
          const seconds = live.running ? live.seconds : data.seconds;
          const stopped = !live.running || live.paused;
          if (!feeding) {
            const now = Date.now();
            setSeconds(seconds);
            setStartEpochMs(now - seconds * 1000);
            setPausedAtMs(stopped ? now : null);
            setPausedDurationMs(0);
          }
          setRecovered(!live.running);
          setChildId(selected);
          setSessionId(data.sessionId);
          setPaused(stopped);
          setRunning(true);
        } catch {
          if (active) setFailed(true);
        } finally {
          restoring = false;
        }
      };
      restore();
      listener = AppState.addEventListener('change', restore);
    }
    return () => {
      active = false;
      capture.current = null;
      clearTimeout(initial);
      clearInterval(interval);
      listener?.remove();
    };
  }, [key, selected, sessionId, childId, paused, timer, feeding, setChildId, setSessionId,
    setRunning, setPaused, setSeconds, setStartEpochMs, setPausedAtMs, setPausedDurationMs]);

  return { recovered, blocked, failed, checkpoint: data => capture.current?.(data) };
}
