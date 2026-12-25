import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    Keyboard,
} from 'react-native';

import AppButton from '../../components/Common/AppButton';
import AppInput from '../../components/Common/AppInput';
import colors from '../../theme/colors';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import API from '../../api';
import { showAlert } from '../../context/AlertContext';

export default function ContactUsModal({ visible, onClose }) {
    const [category, setCategory] = useState('General');
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const messageRef = useRef(null);

    useEffect(() => {
        if (visible) {
            const timer = setTimeout(() => {
                messageRef.current?.focus();
            }, 350);
            return () => clearTimeout(timer);
        }
    }, [visible]);

    const submit = async () => {
        if (submitting) return;
        if (subject.trim().length > 120 || message.trim().length > 2000) {
            showAlert({ title: 'Text too long', message: 'Use up to 120 characters for the subject and 2000 for the message.' });
            return;
        }
        if (!message.trim()) {
            showAlert({ title: 'Validation', message: 'Please enter a message' });
            return;
        }

        try {
            setSubmitting(true);
            const input = {
                category: String(category).trim(),
                subject: String(subject || '').trim(),
                message: String(message || '').trim(),
            }

            const res = await API.support.contactUs(input);
            setSubmitting(false);

            if (res.success) {
                const ticket = res.data?.data?.ticketNumber;
                showAlert({ title: 'Success', message: ticket ? 'Request received. Ticket ' + ticket : 'Request received.' });
                resetAndClose();
            } else {
                showAlert({ title: 'Error', message: res.error || 'Failed to send message' });
            }
        } catch (e) {
            setSubmitting(false);
            showAlert({ title: 'Error', message: 'Something went wrong' });
        }
    };

    const resetAndClose = () => {
        setCategory('General');
        setSubject('');
        setMessage('');
        onClose();
    };

    const categories = [
        { key: 'General', icon: 'message-text-outline' },
        { key: 'Bug', icon: 'bug-outline' },
        { key: 'Feedback', icon: 'thumb-up-outline' },
    ];

    return (
        <Modal visible={visible} onRequestClose={resetAndClose} transparent animationType="slide">
            <View style={styles.backdrop}>
                <View style={styles.sheet}>

                    {/* DRAG INDICATOR */}
                    <View style={styles.drag} />

                    {/* HEADER */}
                    <Text style={styles.title}>Contact Us</Text>
                    <Text style={styles.subtitle}>
                        We usually reply within 24 hours
                    </Text>

                    {/* CATEGORY */}
                    <Text style={styles.sectionLabel}>Category</Text>
                    <View style={styles.categoryRow}>
                        {categories.map(item => {
                            const active = category === item.key;
                            return (
                                <TouchableOpacity
                                    key={item.key}
                                    style={[
                                        styles.categoryChip,
                                        active && styles.categoryChipActive,
                                    ]}
                                    onPress={() => setCategory(item.key)}
                                >
                                    <Icon
                                        name={item.icon}
                                        size={16}
                                        color={active ? colors.whiteFF : colors.grey6A}
                                    />
                                    <Text
                                        style={[
                                            styles.categoryText,
                                            active && styles.categoryTextActive,
                                        ]}
                                    >
                                        {item.key}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    {/* SUBJECT */}
                    <Text style={styles.sectionLabel}>Subject (optional)</Text>
                    <AppInput
                        placeholder="Short summary"
                        value={subject}
                        onChangeText={setSubject}
                        addStyleContainer={styles.input}
                    />

                    {/* MESSAGE */}
                    <Text style={styles.sectionLabel}>Message</Text>
                    <AppInput
                        ref={messageRef}
                        placeholder="Describe your issue or question in detail"
                        value={message}
                        onChangeText={setMessage}
                        multiline
                        addStyleContainer={[styles.input, styles.messageBox]}
                    />

                    {/* INFO */}
                    <View style={styles.infoBox}>
                        <Icon
                            name="information-outline"
                            size={16}
                            color={colors.grey6A}
                        />
                        <Text style={styles.infoText}>
                            Include your device model and app version if relevant.
                        </Text>
                    </View>

                    {/* ACTIONS */}
                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={resetAndClose}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.saveBtn, submitting ? { opacity: 0.6 } : null]} onPress={submit} disabled={submitting}>
                            <Text style={styles.saveText}>Send Message</Text>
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

    categoryRow: {
        flexDirection: 'row',
        marginBottom: hp(16),
    },

    categoryChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: wp(12),
        height: hp(34),
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.greyD1,
        marginRight: wp(8),
    },

    categoryChipActive: {
        backgroundColor: colors.blueTheme,
        borderColor: colors.blueTheme,
    },

    categoryText: {
        marginLeft: wp(6),
        fontSize: fonts.size.font12,
        color: colors.grey6A,
        fontFamily: fonts.type.medium,
    },

    categoryTextActive: {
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
