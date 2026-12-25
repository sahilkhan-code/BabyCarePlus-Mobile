import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
} from 'react-native';
import AppInput from './AppInput';
import DateTimePicker from '@react-native-community/datetimepicker';
import { showAlert } from '../../context/AlertContext';
import moment from 'moment';
import { hp, wp } from '../Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import colors from '../../theme/colors';
import SwipeableSheet from './SwipeableSheet';

const DIAPER_TYPES = [
    { label: 'Wet', value: 'WET' },
    { label: 'Dirty', value: 'DIRTY' },
    { label: 'Both', value: 'MIXED' },
    { label: 'Dry', value: 'DRY' },
];

export default function ManualAddModal({
    visible,
    onClose,
    dateTime,
    setDateTime,
    onSaveFeed,
    onSaveSleep,
    onSaveDiaper
}) {
    const [tab, setTab] = useState('feed');
    const [feedType, setFeedType] = useState('BREASTFEEDING');
    const [diaperType, setDiaperType] = useState('WET');

    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);

    const [duration, setDuration] = useState('');
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');

    const onDateChange = (event, selectedDate) => {
        setShowDatePicker(false);
        if (event.type === 'set' && selectedDate) {
            const newDate = new Date(dateTime);
            newDate.setFullYear(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
            setDateTime(newDate);
            // On Android, show time picker immediately after date
            setTimeout(() => setShowTimePicker(true), 150);
        }
    };

    const onTimeChange = (event, selectedTime) => {
        setShowTimePicker(false);
        if (event.type === 'set' && selectedTime) {
            const newDate = new Date(dateTime);
            newDate.setHours(selectedTime.getHours(), selectedTime.getMinutes(), 0, 0);
            if (newDate.getHours() !== selectedTime.getHours()) {
                showAlert({ title: 'Invalid time', message: 'That time does not exist on this date.' });
                return;
            }
            setDateTime(newDate);
        }
    };

    const handleSave = () => {
        if (dateTime > new Date()) {
            showAlert({
                title: 'Invalid Time',
                message: 'Activity time cannot be in the future.'
            });
            return;
        }

        if (tab !== 'diaper') {
            const bottle = tab === 'feed' && feedType === 'BOTTLE';
            const value = bottle ? Number(amount) : Number(duration) * 60;
            if (!Number.isSafeInteger(value) || value <= 0) {
                showAlert({ title: 'Check activity', message: bottle ? 'Enter a positive whole number of ml.' : 'Enter a positive duration in minutes.' });
                return;
            }
        }
        const basePayload = {
            note,
        };

        if (tab === 'feed') {
            if (feedType === 'BREASTFEEDING') {
                onSaveFeed({
                    ...basePayload,
                    startedAt: dateTime,
                    feedType: 'BREASTFEEDING',
                    durationSec: Number(duration) * 60,
                });
            } else {
                onSaveFeed({
                    ...basePayload,
                    startedAt: dateTime,
                    feedType: 'BOTTLE',
                    amountMl: Number(amount),
                });
            }
        } else if (tab === 'sleep') {
            onSaveSleep({
                ...basePayload,
                startedAt: dateTime,
                durationSec: Number(duration) * 60,
            });
        } else if (tab === 'diaper') {
            onSaveDiaper({
                ...basePayload,
                time: dateTime,
                type: diaperType,
            });
        }
    };

    return (
        <SwipeableSheet visible={visible} onClose={onClose}>
            <View style={styles.sheetContent}>
                <Text style={styles.title}>Add Activity</Text>

                {/* MAIN TABS */}
                <View style={styles.tabRow}>
                    {['feed', 'sleep', 'diaper'].map(t => (
                        <TouchableOpacity
                            key={t}
                            onPress={() => setTab(t)}
                            style={[styles.tab, tab === t && styles.tabActive]}
                        >
                            <Text
                                style={[
                                    styles.tabText,
                                    tab === t && styles.tabTextActive,
                                ]}
                            >
                                {t.charAt(0).toUpperCase() + t.slice(1)}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* FEED TYPE SELECTOR */}
                {tab === 'feed' && (
                    <View style={styles.subTabRow}>
                        {['BREASTFEEDING', 'BOTTLE'].map(t => (
                            <TouchableOpacity
                                key={t}
                                onPress={() => setFeedType(t)}
                                style={[
                                    styles.subTab,
                                    feedType === t && styles.subTabActive,
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.subTabText,
                                        feedType === t && styles.subTabTextActive,
                                    ]}
                                >
                                    {t === 'BREASTFEEDING' ? 'Breast' : 'Bottle'}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                {/* DIAPER TYPE SELECTOR */}
                {tab === 'diaper' && (
                    <View style={styles.typeGrid}>
                        {DIAPER_TYPES.map(t => (
                            <TouchableOpacity
                                key={t.value}
                                onPress={() => setDiaperType(t.value)}
                                style={[
                                    styles.typeBtn,
                                    diaperType === t.value && styles.typeBtnActive,
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.typeBtnText,
                                        diaperType === t.value && styles.typeBtnTextActive,
                                    ]}
                                >
                                    {t.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                {/* DATE + TIME FIELD */}
                <View style={styles.section}>
                    <Text style={styles.label}>Date & Time</Text>
                    <TouchableOpacity
                        style={styles.dateField}
                        onPress={() => setShowDatePicker(true)}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.dateText}>
                            {moment(dateTime).format('DD MMM, hh:mm A')}
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* FORMS */}
                <View style={styles.formSection}>
                    {(tab === 'sleep' || (tab === 'feed' && feedType === 'BREASTFEEDING')) && (
                        <AppInput
                            label="Duration (minutes)"
                            value={duration}
                            onChangeText={setDuration}
                            keyboardType="numeric"
                            placeholder="e.g. 20"
                        />
                    )}

                    {tab === 'feed' && feedType === 'BOTTLE' && (
                        <AppInput
                            label="Amount (ml)"
                            value={amount}
                            onChangeText={setAmount}
                            keyboardType="numeric"
                            placeholder="e.g. 120"
                        />
                    )}

                    <AppInput
                        label="Note"
                        value={note}
                        onChangeText={setNote}
                        multiline
                        placeholder="Any comments..."
                    />
                </View>

                {/* ACTIONS */}
                <View style={styles.footer}>
                    <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                        <Text style={styles.cancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                        <Text style={styles.saveText}>Save Entry</Text>
                    </TouchableOpacity>
                </View>

                {showDatePicker && (
                    <DateTimePicker
                        value={dateTime}
                        mode="date"
                        display="default"
                        onChange={onDateChange}
                        maximumDate={new Date()}
                    />
                )}

                {showTimePicker && (
                    <DateTimePicker
                        value={dateTime}
                        mode="time"
                        display="default"
                        onChange={onTimeChange}
                        maximumDate={new Date()}
                    />
                )}
            </View>
        </SwipeableSheet>
    );
}

const styles = StyleSheet.create({
    sheetContent: {
        padding: wp(20),
        paddingBottom: hp(30),
    },
    title: {
        fontSize: fonts.size.font20,
        fontFamily: fonts.type.bold,
        color: '#0F172A',
        marginBottom: hp(20),
        textAlign: 'center',
    },
    tabRow: {
        flexDirection: 'row',
        backgroundColor: '#F1F5F9',
        borderRadius: 14,
        padding: wp(4),
        marginBottom: hp(20),
    },
    tab: {
        flex: 1,
        height: hp(36),
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    tabActive: {
        backgroundColor: colors.blueTheme,
        shadowColor: colors.blueTheme,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    tabText: {
        fontSize: fonts.size.font13,
        color: '#64748B',
        fontFamily: fonts.type.medium,
    },
    tabTextActive: {
        color: '#fff',
        fontFamily: fonts.type.bold,
    },
    subTabRow: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: wp(4),
        marginBottom: hp(20),
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    subTab: {
        flex: 1,
        paddingVertical: hp(8),
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    subTabActive: {
        backgroundColor: '#EEF2FF',
    },
    subTabText: {
        fontSize: fonts.size.font12,
        color: '#64748B',
        fontFamily: fonts.type.medium,
    },
    subTabTextActive: {
        color: colors.blueTheme,
        fontFamily: fonts.type.bold,
    },
    typeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        marginBottom: hp(20),
    },
    typeBtn: {
        width: '48%',
        paddingVertical: hp(12),
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        alignItems: 'center',
        marginBottom: hp(10),
        backgroundColor: '#fff',
    },
    typeBtnActive: {
        backgroundColor: colors.indigo50,
        borderColor: colors.blueTheme,
    },
    typeBtnText: {
        fontSize: fonts.size.font13,
        color: colors.slate500,
        fontFamily: fonts.type.medium,
    },
    typeBtnTextActive: {
        color: colors.blueTheme,
        fontFamily: fonts.type.bold,
    },
    section: {
        marginBottom: hp(20),
    },
    label: {
        fontSize: fonts.size.font12,
        color: colors.slate500,
        fontFamily: fonts.type.bold,
        marginBottom: hp(8),
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    dateField: {
        backgroundColor: colors.slate50,
        borderWidth: 1,
        borderColor: colors.slate200,
        borderRadius: 12,
        paddingVertical: hp(12),
        paddingHorizontal: wp(16),
    },
    dateText: {
        fontSize: fonts.size.font14,
        color: colors.slate900,
        fontFamily: fonts.type.medium,
    },
    formSection: {
        marginBottom: hp(24),
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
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
        color: '#fff',
        fontFamily: fonts.type.bold,
    },
});
