import React from 'react';
import {
    View,
    Text,
    Modal,
    StyleSheet,
    TouchableOpacity,
    Pressable,
} from 'react-native';
import { hp, wp } from './HeightWidthRation';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';

export function CustomActions({
    visible,
    title = 'Actions',
    options = [],
    onCancel,
    onEditPress,
    onDeletePress
}) {
    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onCancel}
        >
            <Pressable style={styles.overlay} onPress={onCancel}>
                <Pressable style={styles.sheet}>
                    {title ? <Text style={styles.title}>{title}</Text> : null}

                    {options.map((item, index) => (
                        <TouchableOpacity
                            key={index}
                            onPress={item.onPress}
                            style={[
                                styles.option,
                                item.destructive && styles.destructiveOption,
                            ]}
                        >
                            <Text
                                style={[
                                    styles.optionText,
                                    item.destructive && styles.destructiveText,
                                ]}
                            >
                                {item.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </Pressable>

                {/* Cancel Button */}
                <View style={styles.cancelWrapper}>
                    <TouchableOpacity
                        style={styles.cancelButton}
                        onPress={onCancel}
                    >
                        <Text style={styles.cancelText}>Cancel</Text>
                    </TouchableOpacity>
                </View>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'flex-end',
        paddingBottom: hp(10),
    },

    sheet: {
        backgroundColor: colors.slate50,
        borderRadius: hp(14),
        marginHorizontal: wp(12),
        overflow: 'hidden',
    },

    title: {
        textAlign: 'center',
        paddingVertical: hp(12),
        fontSize: fonts.size.font13,
        color: colors.slate500,
        borderBottomWidth: 1,
        borderColor: colors.slate200,
        fontFamily: fonts.type.medium,
    },

    option: {
        paddingVertical: hp(16),
        alignItems: 'center',
        borderBottomWidth: 1,
        borderColor: colors.slate200,
        backgroundColor: colors.whiteFF,
    },

    optionText: {
        fontSize: fonts.size.font16,
        color: colors.slate900,
        fontFamily: fonts.type.medium,
    },

    destructiveOption: {
        backgroundColor: colors.whiteFF,
    },

    destructiveText: {
        color: colors.redCancel,
        fontFamily: fonts.type.semiBold,
    },

    cancelWrapper: {
        marginTop: hp(8),
        marginHorizontal: wp(12),
    },

    cancelButton: {
        backgroundColor: colors.whiteFF,
        borderRadius: hp(14),
        paddingVertical: hp(16),
        alignItems: 'center',
    },

    cancelText: {
        fontSize: fonts.size.font16,
        color: colors.blueTheme,
        fontFamily: fonts.type.semiBold,
    },
});
