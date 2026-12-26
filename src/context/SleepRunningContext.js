import React, { createContext, useState } from 'react';

import useTimerRecovery from '../hooks/useTimerRecovery';

export const SleepRunningContext = createContext();

export const SleepRunningProvider = ({ children }) => {
    const [childId, setChildId] = useState(null);
    const [running, setRunning] = useState(false);
    const [seconds, setSeconds] = useState(0);
    const [sessionId, setSessionId] = useState(null);
    const [paused, setPaused] = useState(false);
    const [startEpochMs, setStartEpochMs] = useState(null);
    const [pausedAtMs, setPausedAtMs] = useState(null);
    const [pausedDurationMs, setPausedDurationMs] = useState(0);

    const recovery = useTimerRecovery('Sleep', {
        sessionId, childId, paused, setChildId, setSessionId, setRunning, setPaused,
        setSeconds, setStartEpochMs, setPausedAtMs, setPausedDurationMs,
    });

    return (
        <SleepRunningContext.Provider
            value={{
                recovery,
                childId,
                setChildId,
                running,
                setRunning,
                seconds,
                setSeconds,
                sessionId,
                setSessionId,
                paused,
                setPaused,
                startEpochMs,
                setStartEpochMs,
                pausedAtMs,
                setPausedAtMs,
                pausedDurationMs,
                setPausedDurationMs,
            }}
        >
            {children}
        </SleepRunningContext.Provider>
    );
};
