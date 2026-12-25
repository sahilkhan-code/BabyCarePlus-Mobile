import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import AppInput from '../../components/Common/AppInput';
import AppButton from '../../components/Common/AppButton';
import API from '../../api';
import fonts from '../../theme/fonts';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import { showAlert } from '../../context/AlertContext';
import { useThemedStyles } from '../../context/AppThemeContext';

export default function ResetPasswordScreen({ route, navigation }) {
    const { token } = route.params || {};
    const styles = useThemedStyles(createStyles);

    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [loading, setLoading] = useState(false);

    const onReset = async () => {
        if (loading) return;
        if (!token) {
            showAlert({ title: 'Error', message: 'Invalid or expired reset link' });
            return;
        }

        if (!password || !confirm) {
            showAlert({ title: 'Error', message: 'All fields required' });
            return;
        }

        if (password !== confirm) {
            showAlert({ title: 'Error', message: 'Passwords do not match' });
            return;
        }

        if (password.length < 6) {
            showAlert({ title: 'Error', message: 'Password must be at least 6 characters' });
            return;
        }

        if (password.length > 128) {
            showAlert({ title: 'Error', message: 'Password must be 128 characters or fewer' });
            return;
        }

        try {
            setLoading(true);
            const res = await API.user.resetPassword({ token, newPassword: password });
            if (res?.success) {
                showAlert({
                    title: 'Success',
                    message: res.data?.message || 'Password reset successfully',
                });
                navigation.replace('Login');
            } else {
                showAlert({
                    title: 'Error',
                    message: res?.error || 'Invalid or expired reset link',
                });
            }
        } catch (e) {
            showAlert({ title: 'Error', message: e?.message || 'Something went wrong' });
        } finally {
            setLoading(false);
        }
    };

    const onCancel = () => navigation.replace('Login');

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Reset Password</Text>

            <AppInput
                label="New Password"
                placeholder="Enter new password"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
            />

            <AppInput
                label="Confirm Password"
                placeholder="Confirm new password"
                secureTextEntry
                value={confirm}
                onChangeText={setConfirm}
            />

            <View style={styles.buttonsContainer}>
                <AppButton
                    title="Cancel"
                    onPress={onCancel}
                    loading={loading}
                    addStyle={{ width: wp(140) }}
                />
                <AppButton
                    title="Reset Password"
                    onPress={onReset}
                    loading={loading}
                    addStyle={{ width: wp(140) }}
                />
            </View>
        </View>
    );
}

const createStyles = (colors) => StyleSheet.create({
    container: {
        flex: 1,
        padding: hp(20),
        backgroundColor: colors.whiteFF,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: fonts.size.font20,
        fontFamily: fonts.type.semiBold,
        color: colors.black07,
        marginBottom: hp(20),
        alignSelf: 'flex-start',
    },
    buttonsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: hp(20),
        width: '100%'
    }
});
