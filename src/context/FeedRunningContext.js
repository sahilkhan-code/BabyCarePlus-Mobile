import React, { createContext, useState } from 'react';

import useTimerRecovery from '../hooks/useTimerRecovery';

export const FeedRunningContext = createContext();

export const FeedRunningProvider = ({ children }) => {
    const [running, setRunning] = useState(false);
    const [childId, setChildId] = useState(null);
    const [sessionId, setSessionId] = useState(null);
    const [paused, setPaused] = useState(false);

    const recovery = useTimerRecovery('Feeding', {
        sessionId, childId, paused, setChildId, setSessionId, setRunning, setPaused,
    });

    return (
        <FeedRunningContext.Provider
            value={{
                recovery,
                running,
                setRunning,
                childId,
                setChildId,
                sessionId,
                setSessionId,
                paused,
                setPaused,
            }}
        >
            {children}
        </FeedRunningContext.Provider>
    );
};
