import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from './HeightWidthRation';

const TrackerTimer = ({
    running,
    paused,
    seconds: initialSeconds,
    startEpochMs,
    pausedAtMs,
    pausedDurationMs = 0,
    onPress,
    label = 'Tracking',
    subLabel,
}) => {
    const [displaySeconds, setDisplaySeconds] = useState(initialSeconds);
    const timerRef = useRef(null);

    const computeSeconds = useCallback(() => {
        if (!startEpochMs) return initialSeconds || 0;
        const now = paused && pausedAtMs ? pausedAtMs : Date.now();
        const elapsedMs = Math.max(0, now - startEpochMs - (pausedDurationMs || 0));
        return Math.floor(elapsedMs / 1000);
    }, [initialSeconds, paused, pausedAtMs, pausedDurationMs, startEpochMs]);

    useEffect(() => {
        setDisplaySeconds(computeSeconds());
    }, [computeSeconds, initialSeconds, startEpochMs, pausedAtMs, pausedDurationMs, running, paused]);

    useEffect(() => {
        if (!running) {
            if (timerRef.current) clearInterval(timerRef.current);
            return;
        }

        timerRef.current = setInterval(() => {
            setDisplaySeconds(computeSeconds());
        }, 500);

        return () => clearInterval(timerRef.current);
    }, [computeSeconds, running, paused, startEpochMs, pausedAtMs, pausedDurationMs]);

    const formatTime = (totalSeconds) => {
        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
        const s = (totalSeconds % 60).toString().padStart(2, '0');
        return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
    };

    return (
        <TouchableOpacity
            activeOpacity={0.8}
            onPress={onPress}
            style={[
                styles.timerCircle,
                paused && { opacity: 0.7 }
            ]}
        >
            <Text style={styles.timer}>{formatTime(displaySeconds)}</Text>
            <Text style={styles.timerHint}>
                {!running
                    ? 'Ready'
                    : paused
                        ? 'Paused • Tap to resume'
                        : 'Tap to pause'}
            </Text>
            {running && subLabel && (
                <Text style={styles.subLabel}>
                    {label} • {subLabel}
                </Text>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    timerCircle: {
        width: wp(220),
        height: wp(220),
        borderRadius: wp(220),
        backgroundColor: '#f3f7ff',
        justifyContent: 'center',
        alignItems: 'center',
        alignSelf: 'center',
        marginBottom: hp(16),
        borderWidth: 3,
        borderColor: colors.blueTheme,
    },
    timer: {
        fontSize: hp(42),
        fontFamily: fonts.type.semiBold,
        color: colors.blueTheme,
    },
    timerHint: {
        fontSize: fonts.size.font12,
        color: colors.black07,
        fontFamily: fonts.type.medium,
    },
    subLabel: {
        marginTop: hp(6),
        fontSize: hp(12),
        color: colors.black07,
        fontFamily: fonts.type.medium,
    }
});

export default TrackerTimer;
