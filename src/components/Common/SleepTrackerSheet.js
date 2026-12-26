import { finishTimer } from '../../services/finishTimer';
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

export default function SleepTrackerSheet({
    visible,
    onClose,
    onSave,
    onStart,
    onStop,
}) {

    const { activeChild } = useContext(AuthContext);

    const {
        recovery,
        running,
        setRunning,
        childId: timerChildId,
        setChildId,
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
                if (res?.running && timerChildId && timerChildId !== activeChild?.id) {
                    showAlert({ title: 'Sleep timer in use', message: 'Return to the child who started the timer.' });
                    onClose();
                    return;
                }
                if (res?.running) {
                    setRunning(true);
                    const s = res.seconds || 0;
                    setSeconds(s);
                    setPausedDurationMs(0);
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
    }, [
        visible,
        timerChildId,
        activeChild?.id,
        setPaused,
        setPausedAtMs,
        setRunning,
        setSeconds,
        setSessionId,
        setStartEpochMs,
        setPausedDurationMs,
    ]);

    const starting = useRef(false);
    const startSleep = async () => {
        if (starting.current) return;
        starting.current = true;
        try {
            const current = await SleepModule?.getCurrentTimer();
            if (current?.running || recovery?.blocked) {
                showAlert({ title: 'Sleep timer in use', message: 'Check the selected child before starting another timer.' });
                return;
            }
            const res = await API.sleep.start({
                childId: activeChild.id,
            });

            if (res.success) {
                const id = res.data.data.id;
                setChildId(activeChild.id);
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
        } finally {
            starting.current = false;
        }
    };

    const stopSleep = async () => {
        if (!sessionId || (timerChildId && timerChildId !== activeChild?.id)) return;

        try {
            const native = await SleepModule?.getCurrentTimer();
            if (SleepModule && (!native?.running || native.sessionId !== sessionId)) {
                showAlert({ title: 'Timer changed', message: 'Reopen the sleep tracker to check the active session.' });
                return;
            }
            const now = paused && pausedAtMs ? pausedAtMs : Date.now();
            const elapsed = startEpochMs ? Math.floor((now - startEpochMs - pausedDurationMs) / 1000) : seconds;
            const finalSeconds = native?.running ? native.seconds : Math.max(0, elapsed);
            const input = {
                sessionId,
                childId: activeChild.id,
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
        showAlert({
            title: 'Discard this sleep?', message: 'This will remove the unfinished session.',
            isConfirmation: true, confirmText: 'Discard', cancelText: 'Keep running',
            onConfirm: async () => {
                if (await finishTimer(SleepModule, API.sleep, sessionId, activeChild.id, true)) {
                    resetAll();
                    onStop?.();
                }
            },
        });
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
                        {recovery?.failed ? 'Timer backup unavailable. Keep the app open.'
                            : recovery?.recovered && paused ? 'Interrupted. Check the restored time.'
                                : running ? (paused ? 'Paused' : 'Sleeping') : 'Ready'}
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
