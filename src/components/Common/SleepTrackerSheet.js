import React, { useContext, useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
} from 'react-native';

import AppButton from '../../components/Common/AppButton';
import AppInput from '../../components/Common/AppInput';
import API from '../../api';

import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AuthContext } from '../../context/AuthContext';
import { SleepRunningContext } from '../../context/SleepRunningContext';
import { NativeModules } from 'react-native';
import SwipeableSheet from './SwipeableSheet';
import TrackerTimer from './TrackerTimer';
import { showAlert } from '../../context/AlertContext';

const { SleepModule } = NativeModules;

const AUTO_STOP_SECONDS = 14 * 60 * 60;

export default function SleepTrackerSheet({
    visible,
    onClose,
    onSave,
    onStart,
    onStop,
}) {

    const { activeChild } = useContext(AuthContext);

    const {
        running,
        setRunning,
        seconds,
        setSeconds,
        paused,
        setPaused,
        sessionId,
        setSessionId,
        startEpochMs,
        setStartEpochMs,
        pausedAtMs,
        setPausedAtMs,
        pausedDurationMs,
        setPausedDurationMs,
    } = useContext(SleepRunningContext);

    const [note, setNote] = useState('');

    useEffect(() => {
        if (!visible) return;

        const sync = async () => {
            try {
                if (!SleepModule) return;
                const res = await SleepModule.getCurrentTimer();
                if (res?.running) {
                    setRunning(true);
                    const s = res.seconds || 0;
                    setSeconds(s);
                    setPaused(res.paused || false);
                    setStartEpochMs(Date.now() - (s * 1000));
                    setPausedAtMs(res.paused ? Date.now() : null);
                    if (res.sessionId) {
                        setSessionId(res.sessionId);
                    }
                }
            } catch (e) { }
        };
        sync();
    }, [visible]);

    const formatTime = () => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h.toString().padStart(2, '0')}:${m
            .toString()
            .padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const startSleep = async () => {
        try {
            const res = await API.sleep.start({
                childId: activeChild.id,
            });

            if (res.success) {
                const id = res.data.data.id;
                setSessionId(id);
                setRunning(true);
                setPaused(false);
                setSeconds(0);
                setStartEpochMs(Date.now());
                setPausedAtMs(null);
                setPausedDurationMs(0);
                if (SleepModule) {
                    SleepModule.start(id);
                }

                if (onStart) onStart(res.data.data);
                if (onSave) onSave(res.data.data);
            } else {
                showAlert({ title: 'Error', message: res.error || 'Failed to start sleep session' });
            }
        } catch (e) {
            showAlert({ title: 'Error', message: 'Something went wrong' });
        }
    };

    const stopSleep = async () => {
        if (!sessionId) return;

        let finalSeconds = seconds;
        if (startEpochMs) {
            const now = paused && pausedAtMs ? pausedAtMs : Date.now();
            finalSeconds = Math.floor((now - startEpochMs - (pausedDurationMs || 0)) / 1000);
            setSeconds(finalSeconds);
        }

        try {
            const input = {
                sessionId,
                durationSec: finalSeconds,
                note,
            };

            const res = await API.sleep.stop(input);

            if (res.success) {
                if (onStop) onStop(res.data.data || input);
                if (onSave) onSave(res.data.data || input);

                if (SleepModule) {
                    SleepModule.stop();
                }
                resetAll();
            } else {
                showAlert({ title: 'Error', message: res.error || 'Failed to stop sleep session' });
            }
        } catch (e) {
            showAlert({ title: 'Error', message: 'Something went wrong' });
        }
    };

    const pauseSleep = async () => {
        if (SleepModule) {
            await SleepModule.pause();
        }

        setPausedAtMs(Date.now());
        setPaused(true);
    };

    const resumeSleep = async () => {
        if (SleepModule) {
            await SleepModule.resume();
        }

        if (pausedAtMs) {
            setPausedDurationMs(prev => prev + (Date.now() - pausedAtMs));
        }
        setPausedAtMs(null);
        setPaused(false);
    };

    const resetAll = () => {
        setSeconds(0);
        setPaused(false);
        setNote('');
        setRunning(false);
        setSessionId(null);
        setStartEpochMs(null);
        setPausedAtMs(null);
        setPausedDurationMs(0);
        onClose();
    };

    const cancelSleep = () => {
        if (SleepModule) {
            SleepModule.stop();
        }

        resetAll();
    };


    return (
        <SwipeableSheet visible={visible} onClose={onClose}>
            <View style={styles.sheetContent}>
                <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                    <Icon name="close" size={22} color={colors.grey6A} />
                </TouchableOpacity>

                <Text style={styles.title}>Sleep Tracker</Text>

                <View style={styles.centerBlock}>
                    <TrackerTimer
                        running={running}
                        paused={paused}
                        seconds={seconds}
                        startEpochMs={startEpochMs}
                        pausedAtMs={pausedAtMs}
                        pausedDurationMs={pausedDurationMs}
                        label="Sleep"
                        onPress={() => {
                            if (!running) return;
                            paused ? resumeSleep() : pauseSleep();
                        }}
                    />
                    <Text style={styles.statusText}>
                        {running ? (paused ? 'Paused' : 'Sleeping') : 'Ready'}
                    </Text>
                </View>

                <AppInput
                    label="Note (optional)"
                    placeholder="Night sleep, disturbed…"
                    value={note}
                    onChangeText={setNote}
                />

                {!running ? (
                    <AppButton title="Start Sleep" onPress={startSleep} />
                ) : (
                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={cancelSleep}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.saveBtn} onPress={stopSleep}>
                            <Text style={styles.saveText}>Stop & Save</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        </SwipeableSheet>
    );
}

const styles = StyleSheet.create({
    sheetContent: {
        padding: wp(22),
        paddingBottom: hp(10),
    },

    closeBtn: {
        position: 'absolute',
        right: wp(16),
        top: hp(0),
        zIndex: 10,
    },

    title: {
        fontSize: fonts.size.font18,
        fontFamily: fonts.type.semiBold,
        textAlign: 'center',
        marginBottom: hp(14),
    },

    centerBlock: {
        alignItems: 'center',
        marginBottom: hp(18),
    },

    statusText: {
        fontSize: fonts.size.font16,
        fontFamily: fonts.type.semiBold,
        marginBottom: hp(6),
    },

    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: hp(14),
    },

    cancelBtn: {
        flex: 1,
        marginRight: wp(12),
        height: hp(48),
        justifyContent: 'center',
        alignItems: 'center',
    },

    cancelText: {
        fontSize: fonts.size.font14,
        color: colors.redCancel,
        fontFamily: fonts.type.bold,
    },

    saveBtn: {
        flex: 2,
        height: hp(48),
        backgroundColor: colors.blueTheme,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: colors.blueTheme,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 6,
    },

    saveText: {
        fontSize: fonts.size.font14,
        color: colors.whiteFF,
        fontFamily: fonts.type.bold,
    },
});
