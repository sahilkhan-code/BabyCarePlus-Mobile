import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { flushOfflineQueue, getOfflineQueueCount } from '../services/offlineQueueService';

const ConnectivityContext = createContext(null);

export function ConnectivityProvider({ children }) {
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const syncQueueIfNeeded = async () => {
      setIsSyncing(true);
      const result = await flushOfflineQueue();
      setIsSyncing(false);
      const count = await getOfflineQueueCount();
      setPendingCount(count);
      return result;
    };

    const bootstrap = async () => {
      const count = await getOfflineQueueCount();
      setPendingCount(count);
    };

    bootstrap();

    const unsubscribe = NetInfo.addEventListener(async (state) => {
      const online = Boolean(state.isConnected && (state.isInternetReachable ?? true));
      setIsOnline(online);

      if (online) {
        await syncQueueIfNeeded();
      }
    });

    return unsubscribe;
  }, []);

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

