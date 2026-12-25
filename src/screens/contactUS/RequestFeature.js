import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
} from 'react-native';

import AppButton from '../../components/Common/AppButton';
import AppInput from '../../components/Common/AppInput';
import colors from '../../theme/colors';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import API from '../../api';
import { showAlert } from '../../context/AlertContext';

export default function FeatureRequestModal({ visible, onClose }) {
    const [priority, setPriority] = useState('Nice to have');
    const [feature, setFeature] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const inputRef = useRef(null);

    useEffect(() => {
        if (visible) {
            const timer = setTimeout(() => {
                inputRef.current?.focus();
            }, 350);
            return () => clearTimeout(timer);
        }
    }, [visible]);

    const submit = async () => {
        if (submitting) return;
        if (feature.trim().length > 2000) {
            showAlert({ title: 'Text too long', message: 'Use up to 2000 characters for the description.' });
            return;
        }
        if (!feature.trim()) {
            showAlert({ title: 'Validation', message: 'Please describe your feature idea' });
            return;
        }

        try {
            setSubmitting(true);
            const input = {
                priority: String(priority).trim(),
                description: String(feature || '').trim(),
            }

            const res = await API.support.featureRequest(input);
            setSubmitting(false);

            if (res.success) {
                const ticket = res.data?.data?.ticketNumber;
                showAlert({ title: 'Success', message: ticket ? 'Request received. Ticket ' + ticket : 'Request received.' });
                resetAndClose();
            } else {
                showAlert({ title: 'Error', message: res.error || 'Failed to submit request' });
            }
        } catch (e) {
            setSubmitting(false);
            showAlert({ title: 'Error', message: 'Something went wrong' });
        }
    };

    const resetAndClose = () => {
        setPriority('Nice to have');
        setFeature('');
        onClose();
    };

    const priorities = [
        { key: 'Nice to have', icon: 'star-outline' },
        { key: 'Important', icon: 'alert-circle-outline' },
        { key: 'Critical', icon: 'fire' },
    ];

    return (
        <Modal visible={visible} onRequestClose={resetAndClose} transparent animationType="slide">
            <View style={styles.backdrop}>
                <View style={styles.sheet}>

                    {/* DRAG INDICATOR */}
                    <View style={styles.drag} />

                    {/* HEADER */}
                    <Text style={styles.title}>Request a Feature</Text>
                    <Text style={styles.subtitle}>
                        Tell us what would make BabyCare+ better for you
                    </Text>

                    {/* PRIORITY */}
                    <Text style={styles.sectionLabel}>Priority</Text>
                    <View style={styles.priorityRow}>
                        {priorities.map(item => {
                            const active = priority === item.key;
                            return (
                                <TouchableOpacity
                                    key={item.key}
                                    style={[
                                        styles.priorityChip,
                                        active && styles.priorityChipActive,
                                    ]}
                                    onPress={() => setPriority(item.key)}
                                >
                                    <Icon
                                        name={item.icon}
                                        size={16}
                                        color={active ? colors.whiteFF : colors.grey6A}
                                    />
                                    <Text
                                        style={[
                                            styles.priorityText,
                                            active && styles.priorityTextActive,
                                        ]}
                                    >
                                        {item.key}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    {/* FEATURE INPUT */}
                    <Text style={styles.sectionLabel}>Describe your idea</Text>
                    <AppInput
                        ref={inputRef}
                        placeholder="Example: Ability to export growth charts as PDF"
                        value={feature}
                        onChangeText={setFeature}
                        multiline
                        addStyleContainer={[styles.input, styles.messageBox]}
                    />

                    {/* INFO */}
                    <View style={styles.infoBox}>
                        <Icon
                            name="lightbulb-on-outline"
                            size={16}
                            color={colors.grey6A}
                        />
                        <Text style={styles.infoText}>
                            The more details you share, the better we can build it.
                        </Text>
                    </View>

                    {/* ACTIONS */}
                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={resetAndClose}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.saveBtn, submitting ? { opacity: 0.6 } : null]} onPress={submit} disabled={submitting}>
                            <Text style={styles.saveText}>Submit Request</Text>
                        </TouchableOpacity>
                    </View>

                </View>
            </View>
        </Modal>
    );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'flex-end',
    },

    sheet: {
        backgroundColor: colors.whiteFF,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: wp(22),
        paddingBottom: hp(28),
        elevation: 12,
    },

    drag: {
        width: wp(42),
        height: hp(4),
        borderRadius: 4,
        backgroundColor: colors.greyD1,
        alignSelf: 'center',
        marginBottom: hp(12),
    },

    title: {
        fontSize: fonts.size.font18,
        fontFamily: fonts.type.semiBold,
        textAlign: 'center',
    },

    subtitle: {
        fontSize: fonts.size.font12,
        color: colors.grey6A,
        textAlign: 'center',
        marginTop: hp(4),
        marginBottom: hp(18),
    },

    sectionLabel: {
        fontSize: fonts.size.font13,
        fontFamily: fonts.type.semiBold,
        marginBottom: hp(6),
        color: colors.black34,
    },

    priorityRow: {
        flexDirection: 'row',
        marginBottom: hp(16),
    },

    priorityChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: wp(12),
        height: hp(34),
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.greyD1,
        marginRight: wp(8),
    },

    priorityChipActive: {
        backgroundColor: colors.blueTheme,
        borderColor: colors.blueTheme,
    },

    priorityText: {
        marginLeft: wp(6),
        fontSize: fonts.size.font12,
        color: colors.grey6A,
        fontFamily: fonts.type.medium,
    },

    priorityTextActive: {
        color: colors.whiteFF,
    },

    input: {
        height: hp(38),
        borderRadius: 10,
        marginBottom: hp(14),
    },

    messageBox: {
        height: hp(110),
    },

    infoBox: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: hp(6),
    },

    infoText: {
        marginLeft: wp(6),
        fontSize: fonts.size.font11,
        color: colors.grey6A,
    },

    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: hp(26),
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
