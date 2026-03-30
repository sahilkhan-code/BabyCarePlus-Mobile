import React, { createContext, useState } from 'react';

export const SleepRunningContext = createContext();

export const SleepRunningProvider = ({ children }) => {
    const [running, setRunning] = useState(false);
    const [seconds, setSeconds] = useState(0);
    const [sessionId, setSessionId] = useState(null);
    const [paused, setPaused] = useState(false);
    const [startEpochMs, setStartEpochMs] = useState(null);
    const [pausedAtMs, setPausedAtMs] = useState(null);
    const [pausedDurationMs, setPausedDurationMs] = useState(0);

    return (
        <SleepRunningContext.Provider
            value={{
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
