import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useConnectivity } from '../../context/ConnectivityContext';
import fonts from '../../theme/fonts';
import { hp } from './HeightWidthRation';
import { useThemedStyles } from '../../context/AppThemeContext';

export default function ConnectivityToast() {
  const insets = useSafeAreaInsets();
  const { isOnline, isSyncing, pendingCount } = useConnectivity();
  const styles = useThemedStyles(createStyles);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const isOffline = !isOnline;
  const shouldShow = isOffline || isSyncing || pendingCount > 0;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: shouldShow ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim, shouldShow]);

  if (!shouldShow) return null;

  const backgroundColor = isOffline ? '#B91C1C' : '#1D4ED8';

  const message = isOffline
    ? 'Offline. Pending changes ' + pendingCount
    : isSyncing ? 'Syncing changes...' : pendingCount + ' pending changes. Retry in Settings.';

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.container,
        {
          paddingTop: insets.top + hp(6),
          backgroundColor,
          opacity: fadeAnim,
        },
      ]}
    >
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const createStyles = (colors) => StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    elevation: 10,
    paddingBottom: hp(10),
    paddingHorizontal: hp(12),
  },
  text: {
    color: colors.whiteFF,
    textAlign: 'center',
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
  },
});
