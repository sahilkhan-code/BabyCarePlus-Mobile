import React, { useContext, useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    ScrollView,
    Dimensions,
} from 'react-native';

import AppInput from '../../components/Common/AppInput';
import AppButton from '../../components/Common/AppButton';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AuthContext } from '../../context/AuthContext';
import DateTimePicker from '@react-native-community/datetimepicker';
import API from '../../api';
import { scheduleNotification } from '../../utils/notificationHelper';
import SwipeableSheet from './SwipeableSheet';
import { showAlert } from '../../context/AlertContext';

const TYPES = ['Wet', 'Dirty', 'Mixed'];
const TYPE_ICONS = {
    Wet: 'water-outline',
    Dirty: 'emoticon-poop',
    Mixed: 'swap-horizontal-bold',
};
const REMINDERS = [2, 4];
const COLORS_LIST = ['Yellow', 'Mustard', 'Green', 'Brown', 'Black', 'Red'];
const CONSISTENCY_LIST = ['Loose', 'Seedy', 'Thick', 'Normal', 'Dry'];
const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function DiaperSheet({ visible, onClose, onSave }) {
    const { activeChild } = useContext(AuthContext);

    const [type, setType] = useState('Wet');
    const [note, setNote] = useState('');
    const [color, setColor] = useState(null);
    const [consistency, setConsistency] = useState(null);

    const [remindAfter, setRemindAfter] = useState(null);
    const [isCustomReminder, setIsCustomReminder] = useState(false);
    const [customReminder, setCustomReminder] = useState('');

    const [time, setTime] = useState(new Date());
    const [showPicker, setShowPicker] = useState(false);
    const [lastLog, setLastLog] = useState(null);


    useEffect(() => {
        if (visible) setTime(new Date());
    }, [visible]);

    const [saving, setSaving] = useState(false);
    const logDiaper = async () => {
        if (saving) return;
        if (isCustomReminder && (!Number.isSafeInteger(Number(customReminder)) || Number(customReminder) < 1)) {
            showAlert({ title: 'Check reminder', message: 'Enter a positive whole number of minutes.' });
            return;
        }
        setSaving(true);
        try {
            const finalReminder = isCustomReminder
                ? Number(customReminder) || null
                : remindAfter
                    ? remindAfter * 60
                    : null;

            const payload = {
                childId: activeChild?.id,
                type: type.toUpperCase(),
                time,
                note,
                color: type === 'Wet' ? null : color,
                consistency: type === 'Wet' ? null : consistency,
                remindAfterMin: finalReminder || null,
            };

            const res = await API.diaper.manualAdd(payload);
            if (!res?.success && !res?.queued) {
                showAlert({ title: 'Error', message: res?.error || 'Failed to save diaper' });
                return;
            }
            setLastLog({ ...payload, type });
            if (finalReminder) {
                await scheduleNotification({
                    id: `diaper-${activeChild?.id}-${Date.now()}`,
                    title: 'Diaper Change Reminder 🧷',
                    body: `Time to check ${activeChild?.name}'s diaper`,
                    delayMin: finalReminder,
                }).catch(() => {
                    showAlert({ title: 'Diaper logged', message: 'The reminder could not be scheduled. Check notifications.' });
                });

            }

            if (res.success && onSave) onSave(res.data?.data || payload);

            onClose();
            setType('Wet');
            setNote('');
            setColor(null);
            setConsistency(null);
            setRemindAfter(null);
            setIsCustomReminder(false);
            setCustomReminder('');
            setTime(new Date());
            setShowPicker(false);
        } catch (e) {
            showAlert({ title: 'Error', message: 'Something went wrong' });
        } finally {
            setSaving(false);
        }
    };


    /* -------- LAST TEXT -------- */
    const getLastText = () => {
        if (!lastLog) return 'No changes yet';

        const diffMin = Math.floor((new Date() - lastLog.time) / 60000);
        if (diffMin < 1) return `Just now (${lastLog.type})`;
        if (diffMin < 60) return `${diffMin} min ago (${lastLog.type})`;

        const hr = Math.floor(diffMin / 60);
        return `${hr} hr ago (${lastLog.type})`;
    };

    return (
        <SwipeableSheet visible={visible} onClose={onClose}>
            <View style={styles.sheetContent}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.scrollContent}
                >
                    {/* CLOSE */}
                    <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                        <Icon name="close" size={22} color={colors.grey6A} />
                    </TouchableOpacity>

                    <Text style={styles.title}>Diaper</Text>

                    {/* LAST CHANGE */}
                    <View style={styles.lastBox}>
                        <Icon name="history" size={18} color={colors.blueTheme} />
                        <Text style={styles.lastText}>
                            Last change: {getLastText()}
                        </Text>
                    </View>

                    {/* TYPE */}
                    <Text style={styles.label}>Type</Text>
                    <View style={styles.typeRow}>
                        {TYPES.map(t => (
                            <TypeChip
                                key={t}
                                label={t}
                                icon={TYPE_ICONS[t]}
                                active={type === t}
                                onPress={() => setType(t)}
                            />
                        ))}
                    </View>

                    {/* COLOR (Conditional) */}
                    {type !== 'Wet' && (
                        <>
                            <Text style={styles.label}>Stool Color</Text>
                            <View style={styles.row}>
                                {COLORS_LIST.map(c => (
                                    <Chip
                                        key={c}
                                        label={c}
                                        active={color === c}
                                        onPress={() => setColor(color === c ? null : c)}
                                    />
                                ))}
                            </View>
                        </>
                    )}

                    {/* CONSISTENCY (Conditional) */}
                    {type !== 'Wet' && (
                        <>
                            <Text style={styles.label}>Stool Consistency</Text>
                            <View style={styles.row}>
                                {CONSISTENCY_LIST.map(c => (
                                    <Chip
                                        key={c}
                                        label={c}
                                        active={consistency === c}
                                        onPress={() => setConsistency(consistency === c ? null : c)}
                                    />
                                ))}
                            </View>
                        </>
                    )}

                    {/* TIME HEADER */}
                    <View style={styles.timeLabelRow}>
                        <Text style={styles.label}>Time</Text>
                        <Text style={styles.editHint}>Tap to edit</Text>
                    </View>

                    {/* TIME BOX */}
                    <TouchableOpacity
                        style={styles.timeBox}
                        onPress={() => setShowPicker(true)}
                    >
                        <Icon name="clock-outline" size={18} color={colors.blueTheme} />

                        <Text style={styles.timeText}>
                            {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>

                        <Icon
                            name="pencil-outline"
                            size={16}
                            color={colors.grey6A}
                            style={{ marginLeft: 'auto' }}
                        />
                    </TouchableOpacity>

                    {/* TIME PICKER */}
                    {showPicker && (
                        <DateTimePicker
                            value={time}
                            mode="time"
                            is24Hour={false}
                            display="default"
                            onChange={(e, selected) => {
                                setShowPicker(false);
                                if (e.type === 'dismissed' || !selected) return;

                                const now = new Date();

                                // prevent future
                                const selectedMinute = new Date(selected);
                                selectedMinute.setSeconds(0, 0);
                                if (selectedMinute > now) {
                                    showAlert({ title: 'Check time', message: 'Choose a time today that has already passed.' });
                                    return;
                                }
                                setTime(selectedMinute);
                            }}
                        />
                    )}

                    {/* REMINDER */}
                    <Text style={styles.label}>Remind me</Text>

                    <View style={styles.row}>
                        {REMINDERS.map(r => (
                            <Chip
                                key={r}
                                label={`${r} hr`}
                                active={!isCustomReminder && remindAfter === r}
                                onPress={() => {
                                    setIsCustomReminder(false);
                                    setRemindAfter(r);
                                }}
                            />
                        ))}

                        <Chip
                            label="Custom"
                            active={isCustomReminder}
                            onPress={() => {
                                setIsCustomReminder(true);
                                setRemindAfter(null);
                            }}
                        />
                    </View>

                    {isCustomReminder && (
                        <AppInput
                            placeholder="Enter minutes (e.g. 90)"
                            keyboardType="number-pad"
                            value={customReminder}
                            onChangeText={setCustomReminder}
                        />
                    )}

                    {/* NOTE */}
                    <AppInput
                        label="Notes"
                        placeholder="Rash / unusual / medicine"
                        value={note}
                        onChangeText={setNote}
                    />

                    {/* BUTTONS */}
                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.saveBtn} disabled={saving} onPress={logDiaper}>
                            <Text style={styles.saveText}>Log Diaper</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </View>
        </SwipeableSheet>
    );
}

/* TYPE CHIP — big icon on top, text below, colorful */
const TYPE_COLORS = {
    Wet: { bg: '#E3F2FD', activeBg: '#42A5F5', icon: '#42A5F5', text: '#1565C0' },
    Dirty: { bg: '#F3E5F5', activeBg: '#AB47BC', icon: '#AB47BC', text: '#7B1FA2' },
    Mixed: { bg: '#FFF3E0', activeBg: '#FFA726', icon: '#FFA726', text: '#E65100' },
};

function TypeChip({ label, icon, active, onPress }) {
    const tc = TYPE_COLORS[label] || TYPE_COLORS.Wet;
    return (
        <TouchableOpacity
            onPress={onPress}
            style={[
                styles.typeChip,
                { backgroundColor: active ? tc.activeBg : tc.bg },
                active && styles.typeChipActive,
            ]}
        >
            <Icon
                name={icon}
                size={32}
                color={active ? colors.whiteFF : tc.icon}
            />
            <Text style={[
                styles.typeChipText,
                { color: active ? colors.whiteFF : tc.text },
                active && styles.typeChipTextActive,
            ]}>
                {label}
            </Text>
        </TouchableOpacity>
    );
}

/* CHIP */
function Chip({ label, active, onPress }) {
    return (
        <TouchableOpacity
            onPress={onPress}
            style={[styles.chip, active && styles.chipActive]}>
            <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {label}
            </Text>
        </TouchableOpacity>
    );
}

/* STYLES */
const styles = StyleSheet.create({
    sheetContent: {
        padding: wp(20),
        maxHeight: SCREEN_HEIGHT * 0.75,
    },
    scrollContent: {
        flexGrow: 1,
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
        marginBottom: hp(12),
        alignSelf: 'center',
    },
    lastBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F2F6FF',
        padding: 12,
        borderRadius: 12,
        marginBottom: hp(14),
    },
    lastText: {
        marginLeft: 8,
        fontSize: fonts.size.font13,
        color: colors.black,
    },
    label: {
        fontSize: fonts.size.font13,
        fontFamily: fonts.type.semiBold,
        marginBottom: hp(6),
    },
    timeLabelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    editHint: {
        fontSize: fonts.size.font11,
        color: colors.grey6A,
    },
    typeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: hp(16),
    },
    typeChip: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: hp(14),
        marginHorizontal: wp(4),
        borderRadius: 50,
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    typeChipActive: {
        borderColor: colors.whiteFF,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 4,
    },
    typeChipText: {
        marginTop: hp(6),
        fontSize: fonts.size.font13,
        fontFamily: fonts.type.semiBold,
    },
    typeChipTextActive: {
        color: colors.whiteFF,
    },
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: hp(12),
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: wp(14),
        height: hp(34),
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.greyD1,
        marginRight: wp(8),
        marginBottom: hp(8),
        justifyContent: 'center',
    },
    chipActive: {
        backgroundColor: colors.blueTheme,
        borderColor: colors.blueTheme,
    },
    chipText: {
        fontSize: fonts.size.font12,
        color: colors.grey6A,
    },
    chipTextActive: {
        color: colors.whiteFF,
        fontFamily: fonts.type.semiBold,
    },
    timeBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F7F8FA',
        padding: 14,
        borderRadius: 10,
        marginBottom: hp(14),
    },
    timeText: {
        marginLeft: 10,
        fontSize: fonts.size.font14,
        fontFamily: fonts.type.semiBold,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: hp(20),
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
