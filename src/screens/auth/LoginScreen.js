import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
  Linking,
} from 'react-native';

import { AuthContext } from '../../context/AuthContext';
import AppButton from '../../components/Common/AppButton';
import AppInput from '../../components/Common/AppInput';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import images from '../../utils/images';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import fonts from '../../theme/fonts';
import ForgotPasswordModal from '../../components/Common/ForgotPasswordComponent';
import { useLoader } from '../../context/LoaderContext';
import { showAlert } from '../../context/AlertContext';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import API from '../../api';
import { normalizeEmail, validateEmail, validatePassword } from '../../utils/validation';
import { analyticsEvents } from '../../services/analyticsService';
import { recordError } from '../../services/crashService';
import { MEDICAL_DISCLAIMER, PRIVACY_POLICY_URL, TERMS_URL } from '../../config/legal';
import { useAppTheme, useThemedStyles } from '../../context/AppThemeContext';

const normalizeAuthResponse = (res) => {
  const data = res?.data?.data ?? res?.data;
  if (data?.user && data.token && data.refreshToken) return data;
  throw new Error('Invalid auth response');
};

const LoginScreen = ({ navigation }) => {
  const { login } = useContext(AuthContext);
  const { showLoader, hideLoader } = useLoader();
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secure, setSecure] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const [forgotVisible, setForgotVisible] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSubmitting, setForgotSubmitting] = useState(false);

  /* ================= EMAIL LOGIN ================= */
  const handleLogin = async () => {
    if (submitting || googleSubmitting) return;
    const safeEmail = normalizeEmail(email);
    const passwordError = validatePassword(password);
    if (!validateEmail(safeEmail)) {
      showAlert({ title: 'Validation', message: 'Please enter a valid email address.' });
      return;
    }
    if (passwordError) {
      showAlert({ title: 'Validation', message: passwordError });
      return;
    }

    try {
      setSubmitting(true);
      showLoader('Signing in...');
      const res = await API.user.login({ email: safeEmail, password });
      if (!res?.success) {
        hideLoader();
        setSubmitting(false);
        analyticsEvents.loginFailed('invalid_credentials');
        showAlert({ title: 'Login Error', message: res?.error || res?.message || 'Login failed' });
        return;
      }

      const { user, token, refreshToken } = normalizeAuthResponse(res);
      await login(user, token, refreshToken);
      hideLoader();
      setSubmitting(false);
      analyticsEvents.loginSuccess('email');

    } catch (err) {
      hideLoader();
      setSubmitting(false);
      analyticsEvents.loginFailed('exception');
      recordError(err, { area: 'login_email' });
      showAlert({ title: 'Error', message: 'Unable to sign in. Please check your network and try again.' });
    }
  };

  /* ================= GOOGLE LOGIN ================= */
  const handleGoogleLogin = async () => {
    if (googleSubmitting || submitting) return;
    try {
      setGoogleSubmitting(true);
      showLoader('Signing in with Google...');
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      try {
        await GoogleSignin.signOut();
      } catch (err) {
        // No previous signed-in account; proceed to account chooser.
      }
      const userInfo = await GoogleSignin.signIn();

      if (userInfo?.type === 'cancelled') {
        hideLoader();
        setGoogleSubmitting(false);
        return;
      }

      let idToken = userInfo?.data?.idToken || userInfo?.idToken;
      if (!idToken) {
        const tokens = await GoogleSignin.getTokens();
        idToken = tokens?.idToken;
      }

      if (!idToken) {
        hideLoader();
        setGoogleSubmitting(false);
        showAlert({ title: 'Google Sign-In', message: 'Unable to retrieve Google security token. Please try again.' });
        return;
      }

      const res = await API.user.googleLogin({ idToken });

      if (!res?.success) {
        hideLoader();
        setGoogleSubmitting(false);
        analyticsEvents.loginFailed('google_failed');
        showAlert({ title: 'Google Login Error', message: res?.message || res?.error || 'Google login failed' });
        return;
      }

      const { user, token, refreshToken } = normalizeAuthResponse(res);
      await login(user, token, refreshToken);
      hideLoader();
      setGoogleSubmitting(false);
      analyticsEvents.loginSuccess('google');

    } catch (error) {
      hideLoader();
      setGoogleSubmitting(false);

      if (error?.code === statusCodes?.SIGN_IN_CANCELLED) {
        return;
      }

      analyticsEvents.loginFailed('google_exception');
      recordError(error, { area: 'login_google' });

      let userMsg = 'Google sign-in failed. Please try again.';
      if (error?.code === statusCodes?.DEVELOPER_ERROR || String(error?.message || '').includes('10')) {
        userMsg = 'Configuration error (Code 10). If you just added the SHA-1 in Firebase Console, Google servers can take 2-5 minutes to activate, or the app needs a rebuild.';
      } else if (error?.code === statusCodes?.PLAY_SERVICES_NOT_AVAILABLE) {
        userMsg = 'Google Play Services is not available or outdated on this device.';
      }

      showAlert({ title: 'Google Sign-In', message: userMsg });
    }
  };

  /* ================= FORGOT PASSWORD ================= */
  const handleForgotPassword = async () => {
    if (forgotSubmitting) return;
    if (!forgotEmail.trim()) {
      showAlert({ title: 'Validation', message: 'Please enter your email' });
      return;
    }
    const safeForgotEmail = normalizeEmail(forgotEmail);
    if (!validateEmail(safeForgotEmail)) {
      showAlert({ title: 'Validation', message: 'Please enter a valid email address' });
      return;
    }
    try {
      setForgotSubmitting(true);
      const res = await API.user.forgotPassword(safeForgotEmail);
      setForgotSubmitting(false);

      if (!res.success) {
        showAlert({ title: 'Error', message: res.message || 'Failed to send email' });
        return;
      }

      setForgotVisible(false);
      setForgotEmail('');
      showAlert({ title: 'Success', message: 'Reset password link sent to your email' });
    } catch (e) {
      setForgotSubmitting(false);
      recordError(e, { area: 'forgot_password' });
      showAlert({ title: 'Error', message: 'Something went wrong' });
    }

  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >

      {/* HEADER */}
      <View style={styles.header}>
        <Image source={images.babyCare} resizeMode="contain" style={styles.logo} />
      </View>

      {/* CARD */}
      <View style={styles.card}>
        <Text style={styles.title}>Welcome Back!</Text>
        <Text style={styles.subtitle}>Sign in to continue to BabyCare+</Text>

        <AppInput
          iconName="email-outline"
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          label="Email"
          addStyleContainer={styles.shadow}
        />

        <View style={styles.passwordWrapper}>
          <AppInput
            iconName="lock-outline"
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={secure}
            label="Password"
            addStyleContainer={styles.shadow}
          />
          <TouchableOpacity style={styles.eye} onPress={() => setSecure(!secure)}>
            <Icon
              name={secure ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.grey71}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.forgotWrap}
          onPress={() => setForgotVisible(true)}
        >
          <Text style={styles.forgot}>Forgot Password?</Text>
        </TouchableOpacity>

        <AppButton
          title="Sign In"
          onPress={handleLogin}
          addStyle={styles.primaryBtn}
          loading={submitting}
          disabled={submitting || googleSubmitting}
        />

        <View style={styles.bottom}>
          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.or}>OR CONTINUE WITH</Text>
            <View style={styles.line} />
          </View>

          <AppButton
            title="Sign in with Google"
            onPress={handleGoogleLogin}
            addStyle={styles.secondaryBtn}
            textStyle={styles.secondaryText}
            iconImage={images.google}
            iconStyle={{ height: hp(20), width: hp(20) }}
            loading={googleSubmitting}
            disabled={submitting || googleSubmitting}
          />

          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.emailLink}>Sign Up with Email</Text>
          </TouchableOpacity>

          <View style={styles.linksRow}>
            <TouchableOpacity onPress={() => Linking.openURL(TERMS_URL)}>
              <Text style={styles.legalLink}>Terms</Text>
            </TouchableOpacity>
            <Text style={styles.dot}>|</Text>
            <TouchableOpacity onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}>
              <Text style={styles.legalLink}>Privacy</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.disclaimer}>{MEDICAL_DISCLAIMER}</Text>
        </View>
      </View>

      {/* FORGOT PASSWORD MODAL */}
      <ForgotPasswordModal
        visible={forgotVisible}
        email={forgotEmail}
        setEmail={setForgotEmail}
        onSubmit={handleForgotPassword}
        onClose={() => setForgotVisible(false)}
      />
    </KeyboardAvoidingView>
  );
};

/* ================= STYLES ================= */
const createStyles = (colors) => StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.blue2FF },
  header: { height: hp(160), justifyContent: 'center', alignItems: 'center' },
  logo: { width: hp(160), height: hp(50), marginTop: hp(40) },
  card: {
    flex: 1,
    backgroundColor: colors.whiteFF,
    borderRadius: wp(22),
    padding: hp(20),
    margin: hp(10),
  },
  title: {
    fontSize: fonts.size.font20,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
    marginBottom: hp(5),
  },
  subtitle: {
    fontSize: fonts.size.font14,
    color: colors.grey71,
    marginBottom: hp(15),
  },
  passwordWrapper: { position: 'relative' },
  eye: { position: 'absolute', right: hp(16), top: hp(24) },
  forgotWrap: { alignItems: 'flex-end', marginBottom: hp(16) },
  forgot: {
    fontSize: fonts.size.font12,
    color: colors.blueTheme,
    fontFamily: fonts.type.semiBold,
  },
  primaryBtn: {
    backgroundColor: colors.blueTheme,
    borderRadius: 8,
    height: hp(40),
  },
  bottom: { marginTop: 'auto' },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: hp(15),
  },
  line: { flex: 1, height: 1, backgroundColor: colors.greyD1 },
  or: {
    marginHorizontal: hp(5),
    fontSize: fonts.size.font10,
    color: colors.grey71,
    fontFamily: fonts.type.regular,
  },
  secondaryBtn: {
    backgroundColor: colors.whiteFF,
    borderWidth: 1,
    borderColor: colors.greyD1,
    height: hp(40),
    elevation: 2,
    borderRadius: 8,
  },
  secondaryText: {
    color: colors.blueTheme,
    fontFamily: fonts.type.semiBold,
  },
  emailLink: {
    marginTop: hp(14),
    textAlign: 'center',
    fontSize: fonts.size.font14,
    color: colors.grey71,
    fontFamily: fonts.type.regular,
  },
  shadow: {
    elevation: 2,
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    shadowColor: colors.black,
  },
  linksRow: {
    marginTop: hp(10),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  legalLink: {
    color: colors.blueTheme,
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.semiBold,
  },
  dot: {
    marginHorizontal: hp(6),
    color: colors.grey71,
  },
  disclaimer: {
    marginTop: hp(6),
    textAlign: 'center',
    fontSize: fonts.size.font10,
    color: colors.grey71,
  },
});

GoogleSignin.configure({
  webClientId:
    '287704850791-4h86l8b0nc8s87hottrkki4av0aqo3i2.apps.googleusercontent.com',
});

export default LoginScreen;
