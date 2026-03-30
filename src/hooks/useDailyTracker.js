import { useState } from 'react';

export default function useDailyTracker() {
  const [feeds, setFeeds] = useState([]);
  const [sleeps, setSleeps] = useState([]);
  const [diapers, setDiapers] = useState([]); // NEW

  /* ---------- FEED ---------- */
  const addFeed = (amount, note = '') => {
    setFeeds(prev => [
      {
        id: Date.now(),
        amount,
        note,
        time: new Date(),
      },
      ...prev,
    ]);
  };

  /* ---------- SLEEP ---------- */
  const startSleep = () => {
    setSleeps(prev => [
      {
        id: Date.now(),
        start: new Date(),
        end: null,
      },
      ...prev,
    ]);
  };

  const stopSleep = () => {
    setSleeps(prev =>
      prev.map(s =>
        s.end === null ? { ...s, end: new Date() } : s
      )
    );
  };

  /* ---------- DIAPER (NEW) ---------- */
  const addDiaper = (log) => {
    setDiapers(prev => [
      {
        id: Date.now(),
        type: log.type || 'Wet',
        note: log.note || '',
        time: log.time ? new Date(log.time) : new Date(),
      },
      ...prev,
    ]);
  };

  /* ---------- TIMELINE ---------- */
  const timeline = [
    ...feeds.map(f => ({
      type: 'FEED',
      time: f.time,
      label: `Fed ${f.amount} ml`,
    })),

    ...sleeps.map(s => ({
      type: 'SLEEP',
      time: s.start,
      label: s.end
        ? `Slept ${Math.round((s.end - s.start) / 60000)} min`
        : 'Sleeping now',
    })),

    ...diapers.map(d => ({
      type: 'DIAPER',
      time: d.time,
      label: `Diaper ${d.type}`,
    })),
  ].sort((a, b) => b.time - a.time);

  return {
    feeds,
    sleeps,
    diapers,
    timeline,
    addFeed,
    startSleep,
    stopSleep,
    addDiaper,
  };
}
