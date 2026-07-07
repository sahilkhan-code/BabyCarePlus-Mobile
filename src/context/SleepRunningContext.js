import React, { createContext, useState, useEffect } from 'react';
import EncryptedStorage from 'react-native-encrypted-storage';

export const SleepRunningContext = createContext();

const SLEEP_STATE_KEY = 'ACTIVE_SLEEP_TIMER_STATE';

export const SleepRunningProvider = ({ children }) => {
    const [running, setRunning] = useState(false);
    const [seconds, setSeconds] = useState(0);
    const [sessionId, setSessionId] = useState(null);
    const [paused, setPaused] = useState(false);
    const [startEpochMs, setStartEpochMs] = useState(null);
    const [pausedAtMs, setPausedAtMs] = useState(null);
    const [pausedDurationMs, setPausedDurationMs] = useState(0);

    // Load persisted state on mount
    useEffect(() => {
        const loadPersistedState = async () => {
            try {
                const raw = await EncryptedStorage.getItem(SLEEP_STATE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed.running) {
                        setRunning(true);
                        setSessionId(parsed.sessionId);
                        setPaused(parsed.paused || false);
                        setStartEpochMs(parsed.startEpochMs);
                        setPausedAtMs(parsed.pausedAtMs);
                        setPausedDurationMs(parsed.pausedDurationMs || 0);

                        if (!parsed.paused && parsed.startEpochMs) {
                            const elapsed = Math.floor((Date.now() - parsed.startEpochMs - (parsed.pausedDurationMs || 0)) / 1000);
                            setSeconds(Math.max(0, elapsed));
                        } else if (parsed.paused && parsed.pausedAtMs && parsed.startEpochMs) {
                            const elapsed = Math.floor((parsed.pausedAtMs - parsed.startEpochMs - (parsed.pausedDurationMs || 0)) / 1000);
                            setSeconds(Math.max(0, elapsed));
                        }
                    }
                }
            } catch (err) {
                // ignore
            }
        };
        loadPersistedState();
    }, []);

    // Save state on change
    useEffect(() => {
        const saveState = async () => {
            try {
                if (running) {
                    const stateObj = {
                        running,
                        sessionId,
                        paused,
                        startEpochMs,
                        pausedAtMs,
                        pausedDurationMs,
                    };
                    await EncryptedStorage.setItem(SLEEP_STATE_KEY, JSON.stringify(stateObj));
                } else {
                    await EncryptedStorage.removeItem(SLEEP_STATE_KEY);
                }
            } catch (err) {
                // ignore
            }
        };
        saveState();
    }, [running, sessionId, paused, startEpochMs, pausedAtMs, pausedDurationMs]);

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
