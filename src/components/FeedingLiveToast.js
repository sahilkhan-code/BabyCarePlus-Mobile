import API from '../api';
import { finishTimer } from '../services/finishTimer';
import eventBus from '../utils/eventBus';
import React, { useCallback, useContext, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, AppState } from 'react-native';
import { FeedRunningContext } from '../context/FeedRunningContext';
import { NativeModules } from 'react-native';
import colors from '../theme/colors';
import fonts from '../theme/fonts';
import { hp, wp } from '../components/Common/HeightWidthRation';

const { FeedingModule } = NativeModules;

export default function FeedingLiveToast({ navigation, childId }) {

    const {
        running,
        setRunning,
        seconds,
        setSeconds,
        paused,
        setPaused,
        sessionId,
        setSessionId,
    } = useContext(FeedRunningContext);


    const syncFromNative = useCallback(async () => {
        try {
            const res = await FeedingModule.getCurrentTimer();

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

    useEffect(() => {
        syncFromNative();
    }, [syncFromNative]);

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

    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');

    return (
        <View style={styles.bar}>

            <TouchableOpacity
                style={{ flex: 1 }}
                onPress={() => navigation.navigate('App', { screen: 'Home', params: { screen: 'Dashboard' } })}
            >
                <Text style={styles.text}>
                    🍼 {paused ? 'Paused' : 'Feeding'} • {m}:{s}
                </Text>
            </TouchableOpacity>

            {/* PAUSE / RESUME */}
            {paused ? (
                <TouchableOpacity
                    onPress={() => {
                        FeedingModule.resume();
                        setPaused(false);
                    }}
                >
                    <Text style={styles.resume}>RESUME</Text>
                </TouchableOpacity>
            ) : (
                <TouchableOpacity
                    onPress={() => {
                        FeedingModule.pause();
                        setPaused(true);
                    }}
                >
                    <Text style={styles.pause}>PAUSE</Text>
                </TouchableOpacity>
            )}

            {/* STOP */}
            <TouchableOpacity
                onPress={async () => {
                    if (await finishTimer(FeedingModule, API.feeding, sessionId, childId)) {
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
        top: hp(45),
        left: wp(10),
        right: wp(10),
        backgroundColor: colors.black,
        padding: wp(12),
        borderRadius: hp(12),
        zIndex: 999,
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
