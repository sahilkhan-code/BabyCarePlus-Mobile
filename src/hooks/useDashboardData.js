import { useEffect, useState, useCallback, useRef } from 'react';
import API from '../api';

export default function useDashboardData(childId) {
  const [data, setData] = useState({
    today: { feeds: 0, sleepMin: 0, diapers: 0 },
    lastGrowth: null,
    nextVaccine: null,
    nextMedicine: null,
    remindersCount: 0,
    streak: { current: 0, best: 0, activeToday: false },
    achievements: [],
    recentActivity: [],
    loading: true,
    hasLoaded: false,
  });

  const request = useRef(0);
  const fetchAll = useCallback(async () => {
    const id = ++request.current;
    if (!childId) return;

    // Only show loading indicator (skeleton) if we haven't loaded data yet
    setData(p => ({ ...p, loading: !p.hasLoaded }));

    try {
      const res = await API.dashboard.get(childId);

      if (id !== request.current) return;

      if (res?.success) {
        setData({
          ...res.data.data,
          loading: false,
          hasLoaded: true,
        });
      } else {
        setData(p => ({ ...p, loading: false }));
      }
    } catch (e) {
      if (id !== request.current) return;
      setData(p => ({ ...p, loading: false }));
    }
  }, [childId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return {
    ...data,
    refetch: fetchAll,
  };
}
