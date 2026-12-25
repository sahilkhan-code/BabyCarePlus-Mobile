import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './AuthContext';
import eventBus from '../utils/eventBus';
import NetInfo from '@react-native-community/netinfo';
import { flushOfflineQueue, getOfflineQueueCount } from '../services/offlineQueueService';

const ConnectivityContext = createContext(null);

export function ConnectivityProvider({ children }) {
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const userId = useContext(AuthContext).user?.id;
  useEffect(() => {
    let active = true;
    const changed = event => {
      if (event.userId === userId) setPendingCount(event.count);
    };
    setPendingCount(0);
    setIsSyncing(false);
    eventBus.on('QUEUE_CHANGED', changed);
    const unsubscribe = NetInfo.addEventListener(async state => {
      const online = Boolean(state.isConnected && (state.isInternetReachable ?? true));
      setIsOnline(online);
      if (!userId) return;
      try {
        if (online) {
          setIsSyncing(true);
          const result = await flushOfflineQueue();
          if (active && result.synced) eventBus.emit('OFFLINE_SYNCED');
        }
        const count = await getOfflineQueueCount();
        if (active) setPendingCount(count);
      } catch {
        // Leave pending work intact until storage becomes available again.
      } finally {
        if (active) setIsSyncing(false);
      }
    });
    return () => {
      active = false;
      eventBus.off('QUEUE_CHANGED', changed);
      unsubscribe();
    };
  }, [userId]);

  const value = useMemo(
    () => ({
      isOnline,
      isSyncing,
      pendingCount,
      refreshPendingCount: async () => {
        const count = await getOfflineQueueCount();
        setPendingCount(count);
      },
    }),
    [isOnline, isSyncing, pendingCount]
  );

  return <ConnectivityContext.Provider value={value}>{children}</ConnectivityContext.Provider>;
}

export function useConnectivity() {
  const context = useContext(ConnectivityContext);
  if (!context) {
    throw new Error('useConnectivity must be used within ConnectivityProvider');
  }
  return context;
}

