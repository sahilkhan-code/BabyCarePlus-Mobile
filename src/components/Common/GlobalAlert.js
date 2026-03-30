import React from 'react';
import {
    View,
    Text,
    Modal,
    TouchableOpacity,
    StyleSheet,
    Animated,
} from 'react-native';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from './HeightWidthRation';

export default function GlobalAlert({
    visible,
    title,
    message,
    onConfirm,
    onCancel,
    confirmText = 'OK',
    cancelText = 'Cancel',
    isConfirmation = false
}) {
    if (!visible) return null;

    return (
        <Modal visible transparent animationType="fade">
            <View style={styles.overlay}>
                <View style={styles.card}>
                    {title ? <Text style={styles.title}>{title}</Text> : null}
                    {message ? <Text style={styles.message}>{message}</Text> : null}

                    <View style={[styles.footer, !isConfirmation && styles.footerCenter]}>
                        {isConfirmation && (
                            <TouchableOpacity
                                style={[styles.btn, styles.cancelBtn]}
                                onPress={onCancel}
                                activeOpacity={0.7}
                            >
                                <Text style={styles.cancelText}>{cancelText}</Text>
                            </TouchableOpacity>
                        )}

                        <TouchableOpacity
                            style={[styles.btn, isConfirmation ? styles.confirmBtn : styles.soleBtn]}
                            onPress={onConfirm}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.confirmText}>{confirmText}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: wp(30),
    },
    card: {
        backgroundColor: '#FFFFFF',
        width: '100%',
        borderRadius: 24,
        padding: wp(24),
        alignItems: 'center',
        // Premium Shadow
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 10,
    },
    title: {
        fontSize: fonts.size.font18,
        fontFamily: fonts.type.bold,
        color: '#0F172A',
        marginBottom: hp(12),
        textAlign: 'center',
    },
    message: {
        fontSize: fonts.size.font15,
        fontFamily: fonts.type.medium,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: hp(22),
        marginBottom: hp(28),
    },
    footer: {
        flexDirection: 'row',
        width: '100%',
        justifyContent: 'space-between',
    },
    footerCenter: {
        justifyContent: 'center',
    },
    btn: {
        height: hp(50),
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        flex: 1,
    },
    soleBtn: {
        maxWidth: wp(140),
        backgroundColor: colors.blueTheme,
    },
    confirmBtn: {
        marginLeft: wp(12),
        backgroundColor: colors.blueTheme,
    },
    cancelBtn: {
        backgroundColor: '#F1F5F9',
    },
    confirmText: {
        fontSize: fonts.size.font14,
        fontFamily: fonts.type.bold,
        color: '#FFFFFF',
    },
    cancelText: {
        fontSize: fonts.size.font14,
        fontFamily: fonts.type.bold,
        color: '#64748B',
    },
});
