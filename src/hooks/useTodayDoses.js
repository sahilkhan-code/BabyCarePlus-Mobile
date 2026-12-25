import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import medicineApi from '../api/medicineApi';
import eventBus from '../utils/eventBus';
import { syncMedicineDoseNotifications } from '../services/medicineNotificationService';

const dayKey = (childId) => {
  const date = new Date();
  return [childId, date.toDateString(), date.getTimezoneOffset()].join('|');
};
const empty = { summary: { taken: 0, missed: 0, upcoming: 0, total: 0 }, missed: [], upcoming: [], medicines: [] };

export default function useTodayDoses(childId) {
  const appState = useRef(AppState.currentState);
  const inFlight = useRef(null);
  const lastFetch = useRef({});
  const [loading, setLoading] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState('');

  const fetchToday = useCallback(async (options = {}) => {
    const force = options.force !== undefined ? !!options.force : true;
    if (!childId) return;
    const key = dayKey(childId);
    if (!force && lastFetch.current.key === key && Date.now() - lastFetch.current.at < 8000) return;
    if (!force && inFlight.current?.key === key) return;
    const request = { key };
    inFlight.current = request;
    setLoading(true);
    setError('');
    try {
      const res = await medicineApi.getToday(childId);
      if (request !== inFlight.current || key !== dayKey(childId)) return;
      if (!res?.success) {
        setError(res?.error || 'Failed to load today schedule');
        return;
      }
      const data = res?.data?.data || {};
      const missedRows = Array.isArray(data.missed) ? data.missed : [];
      const upcomingRows = Array.isArray(data.upcoming) ? data.upcoming : [];
      setSnapshot({
        key, summary: data.summary || empty.summary, missed: missedRows, upcoming: upcomingRows,
        medicines: Array.isArray(data.medicines) ? data.medicines : [],
      });
      lastFetch.current = { key, at: Date.now() };
      try {
        await syncMedicineDoseNotifications();
      } catch (e) {
      }
    } finally {
      if (inFlight.current === request) {
        inFlight.current = null;
        setLoading(false);
      }
    }
  }, [childId]);

  useEffect(() => {
    let timeout;
    const scheduleMidnight = () => {
      clearTimeout(timeout);
      const next = new Date();
      next.setHours(24, 0, 0, 0);
      timeout = setTimeout(() => {
        fetchToday({ force: true });
        scheduleMidnight();
      }, Math.max(1, next.getTime() - Date.now()));
    };
    fetchToday({ force: true });
    scheduleMidnight();
    const onChange = event => {
      if (event.childId === childId && ['medicine', 'dose'].includes(event.entity)) {
        fetchToday({ force: true });
      }
    };
    eventBus.on('CHILD_SYNC', onChange);
    const sub = AppState.addEventListener('change', (next) => {
      if (appState.current.match(/inactive|background/) && next === 'active') {
        scheduleMidnight();
        fetchToday({ force: false });
      }
      appState.current = next;
    });
    return () => {
      clearTimeout(timeout);
      inFlight.current = null;
      eventBus.off('CHILD_SYNC', onChange);
      sub.remove();
    };
  }, [fetchToday, childId]);

  return {
    loading,
    ...(snapshot?.key === dayKey(childId) ? snapshot : empty),
    error,
    refetch: fetchToday,
  };
}
