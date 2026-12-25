import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { AuthContext } from './AuthContext';
import eventBus from '../utils/eventBus';
import NetInfo from '@react-native-community/netinfo';
import { flushOfflineQueue, getOfflineQueueCount } from '../services/offlineQueueService';

const ConnectivityContext = createContext(null);

export function ConnectivityProvider({ children }) {
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const retry = useRef(null);
  const userId = useContext(AuthContext).user?.id;
  useEffect(() => {
    let active = true;
    let syncing = false;
    let connected = false;
    let refreshAgain = false;
    const sync = async () => {
      if (!active || !userId || !connected) return;
      if (syncing) {
        refreshAgain = true;
        return;
      }
      syncing = true;
      try {
        const count = await getOfflineQueueCount();
        if (!active || !count) return;
        setIsSyncing(true);
        const result = await flushOfflineQueue();
        if (active && result.synced) eventBus.emit('OFFLINE_SYNCED', result);
        if (active) setPendingCount(result.failed);
      } catch {
        // Keep the last known count until storage is available.
      } finally {
        syncing = false;
        if (active) setIsSyncing(false);
        if (refreshAgain) {
          refreshAgain = false;
          sync();
        }
      }
    };
    retry.current = sync;
    const changed = event => {
      if (event.userId !== userId) return;
      setPendingCount(event.count);
      if (connected) sync();
    };
    setPendingCount(0);
    setIsSyncing(false);
    eventBus.on('QUEUE_CHANGED', changed);
    const unsubscribe = NetInfo.addEventListener(async state => {
      connected = Boolean(state.isConnected && (state.isInternetReachable ?? true));
      setIsOnline(connected);
      if (!userId) return;
      if (connected) {
        sync();
      } else {
        const count = await getOfflineQueueCount().catch(() => null);
        if (active && !connected && count !== null) setPendingCount(count);
      }
    });
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') sync();
    });
    return () => {
      active = false;
      retry.current = null;
      appState.remove();
      eventBus.off('QUEUE_CHANGED', changed);
      unsubscribe();
    };
  }, [userId]);

  const value = useMemo(
    () => ({
      isOnline,
      isSyncing,
      pendingCount,
      retrySync: () => retry.current?.(),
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

