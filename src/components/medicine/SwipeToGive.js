import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View, Vibration } from 'react-native';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { colors, radius, shadow } from '../../constants/medicineColors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../Common/HeightWidthRation';

export default function SwipeToGive({ onComplete, disabled }) {
  const pending = useRef(false);
  const [done, setDone] = useState(false);
  const translateX = useRef(new Animated.Value(0)).current;
  const [trackW, setTrackW] = useState(0);
  const thumbW = wp(68);
  const maxX = useMemo(() => Math.max(0, trackW - thumbW - wp(8)), [trackW, thumbW]);
  const clamp = (x) => Math.max(0, Math.min(x, maxX));

  useEffect(() => {
    setDone(false);
    translateX.setValue(0);
  }, [disabled, translateX]);

  const reset = () => {
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
  };

  const complete = async () => {
    if (pending.current) return;
    pending.current = true;
    try {
      if (await onComplete()) {
        Vibration.vibrate(20);
        setDone(true);
      } else {
        reset();
      }
    } finally {
      pending.current = false;
    }
  };

  const onGestureEvent = Animated.event([{ nativeEvent: { translationX: translateX } }], {
    useNativeDriver: true,
    listener: (e) => {
      if (done || disabled) return;
      translateX.setValue(clamp(e.nativeEvent.translationX));
    },
  });

  const onStateChange = ({ nativeEvent }) => {
    if (done || disabled || !maxX || pending.current) return;
    if (nativeEvent.state === State.CANCELLED || nativeEvent.state === State.FAILED) return reset();
    if (nativeEvent.state !== State.END) return;
    if (nativeEvent.translationX >= maxX * 0.85) {
      complete();
      return;
    }
    reset();
  };

  return (
    <View style={styles.wrap}>
      <LinearGradient colors={['#1E2C53', '#33457A']} style={styles.track} onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}>
        {!done ? <Text style={styles.hint}>{disabled ? 'Dose already logged' : 'Swipe to give dose ->'}</Text> : null}
        {done ? (
          <View style={styles.successPill}>
            <Text style={styles.successText}>Dose logged</Text>
          </View>
        ) : (
          <PanGestureHandler onGestureEvent={onGestureEvent} onHandlerStateChange={onStateChange} enabled={!disabled}>
            <Animated.View style={[styles.thumb, { transform: [{ translateX }] }]}>
              <Icon name="pill" size={wp(18)} color={colors.white} />
            </Animated.View>
          </PanGestureHandler>
        )}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: hp(14),
  },
  track: {
    borderRadius: radius.lg,
    padding: wp(6),
    height: hp(68),
    justifyContent: 'center',
    ...shadow.lift,
  },
  hint: {
    position: 'absolute',
    alignSelf: 'center',
    color: '#CAD7FF',
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
  },
  thumb: {
    width: wp(68),
    height: hp(56),
    borderRadius: radius.md,
    backgroundColor: colors.mint,
    justifyContent: 'center',
    alignItems: 'center',
  },
  successPill: {
    alignSelf: 'center',
    backgroundColor: colors.mintDark,
    borderRadius: radius.md,
    paddingHorizontal: wp(16),
    paddingVertical: hp(10),
  },
  successText: {
    color: colors.white,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font13,
  },
});
