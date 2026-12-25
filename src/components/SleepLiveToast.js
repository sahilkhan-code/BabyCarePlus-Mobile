import API from '../api';
import { finishTimer } from '../services/finishTimer';
import eventBus from '../utils/eventBus';
import React, { useCallback, useContext, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, AppState } from 'react-native';
import { SleepRunningContext } from '../context/SleepRunningContext';
import { NativeModules } from 'react-native';
import colors from '../theme/colors';
import fonts from '../theme/fonts';
import { hp, wp } from '../components/Common/HeightWidthRation';

const { SleepModule } = NativeModules;

export default function SleepLiveToast({ navigation, childId }) {

    const {
        running,
        setRunning,
        seconds,
        setSeconds,
        paused,
        setPaused,
        sessionId,
        setSessionId,
    } = useContext(SleepRunningContext);


    const syncFromNative = useCallback(async () => {
        try {
            if (!SleepModule) return;
            const res = await SleepModule.getCurrentTimer();

            if (res?.running) {
                setRunning(true);
                setSeconds(res.seconds || 0);
                setPaused(res.paused || false);
                if (res.sessionId) {
                    setSessionId(res.sessionId);
                }
            } else {
                setRunning(false);
            }
        } catch (e) { }
    }, [setPaused, setRunning, setSeconds, setSessionId]);

    /* sync on mount */
    useEffect(() => {
        syncFromNative();
    }, [syncFromNative]);

    /* sync when app returns from background */
    useEffect(() => {
        const sub = AppState.addEventListener('change', state => {
            if (state === 'active') {
                syncFromNative();
            }
        });

        return () => sub.remove();
    }, [syncFromNative]);

    useEffect(() => {
        if (!running) return;

        const t = setInterval(syncFromNative, 2000);
        return () => clearInterval(t);
    }, [running, syncFromNative]);

    if (!running) return null;

    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;

    const timeStr = h > 0
        ? `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
        : `${m}:${s.toString().padStart(2, '0')}`;

    return (
        <View style={styles.bar}>

            <TouchableOpacity
                style={{ flex: 1 }}
                onPress={() => navigation.navigate('App', { screen: 'Home', params: { screen: 'Dashboard' } })}
            >
                <Text style={styles.text}>
                    😴 {paused ? 'Paused' : 'Sleeping'} • {timeStr}
                </Text>
            </TouchableOpacity>

            {/* PAUSE / RESUME */}
            {paused ? (
                <TouchableOpacity
                    onPress={() => {
                        SleepModule.resume();
                        setPaused(false);
                    }}
                >
                    <Text style={styles.resume}>RESUME</Text>
                </TouchableOpacity>
            ) : (
                <TouchableOpacity
                    onPress={() => {
                        SleepModule.pause();
                        setPaused(true);
                    }}
                >
                    <Text style={styles.pause}>PAUSE</Text>
                </TouchableOpacity>
            )}

            {/* STOP */}
            <TouchableOpacity
                onPress={async () => {
                    if (await finishTimer(SleepModule, API.sleep, sessionId, childId)) {
                        setRunning(false);
                        setSeconds(0);
                        setSessionId(null);
                        eventBus.emit('CHILD_SYNC', { childId });
                    }
                }}
            >
                <Text style={styles.stop}>STOP</Text>
            </TouchableOpacity>

        </View>
    );
}

const styles = StyleSheet.create({
    bar: {
        position: 'absolute',
        top: hp(105),
        left: wp(10),
        right: wp(10),
        backgroundColor: colors.black,
        padding: wp(12),
        borderRadius: hp(12),
        zIndex: 998,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 10,
    },
    text: {
        color: colors.whiteFF,
        fontFamily: fonts.type.semiBold,
        fontSize: fonts.size.font14,
        flex: 1,
    },
    pause: {
        color: colors.ytd,
        marginRight: wp(15),
        fontFamily: fonts.type.bold,
        fontSize: fonts.size.font12,
    },
    resume: {
        color: colors.green,
        marginRight: wp(15),
        fontFamily: fonts.type.bold,
        fontSize: fonts.size.font12,
    },
    stop: {
        color: colors.errorColor,
        fontFamily: fonts.type.bold,
        fontSize: fonts.size.font12,
    },
});
