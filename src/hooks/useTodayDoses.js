import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import medicineApi from '../api/medicineApi';
import { syncMedicineDoseNotifications } from '../services/medicineNotificationService';

export default function useTodayDoses(childId) {
  const appState = useRef(AppState.currentState);
  const inFlight = useRef(false);
  const lastFetchAt = useRef(0);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState({ taken: 0, missed: 0, upcoming: 0, total: 0 });
  const [missed, setMissed] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [error, setError] = useState('');

  const fetchToday = useCallback(async (options = {}) => {
    const force = options.force !== undefined ? !!options.force : true;
    if (!childId) return;
    const now = Date.now();
    if (!force && now - lastFetchAt.current < 8000) return;
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    setError('');
    try {
      const res = await medicineApi.getToday(childId);
      if (!res?.success) {
        setError(res?.error || 'Failed to load today schedule');
        return;
      }
      const data = res?.data?.data || {};
      setSummary(data.summary || { taken: 0, missed: 0, upcoming: 0, total: 0 });
      const missedRows = Array.isArray(data.missed) ? data.missed : [];
      const upcomingRows = Array.isArray(data.upcoming) ? data.upcoming : [];
      setMissed(missedRows);
      setUpcoming(upcomingRows);
      setMedicines(Array.isArray(data.medicines) ? data.medicines : []);
      try {
        await syncMedicineDoseNotifications({
          childId,
          upcoming: upcomingRows,
          missed: missedRows,
        });
      } catch (e) {
      }
    } finally {
      lastFetchAt.current = Date.now();
      inFlight.current = false;
      setLoading(false);
    }
  }, [childId]);

  useEffect(() => {
    fetchToday({ force: true });
  }, [fetchToday]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (appState.current.match(/inactive|background/) && next === 'active') {
        // Calling /today re-applies auto-missed rule server-side.
        fetchToday({ force: false });
      }
      appState.current = next;
    });
    return () => sub.remove();
  }, [fetchToday]);

  return {
    loading,
    summary,
    missed,
    upcoming,
    medicines,
    error,
    refetch: fetchToday,
  };
}
