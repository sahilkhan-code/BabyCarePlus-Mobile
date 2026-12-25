import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native';

import AppInput from '../../components/Common/AppInput';
import AppButton from '../../components/Common/AppButton';
import API from '../../api';
import { showAlert } from '../../context/AlertContext';
import SuccessModal from '../../components/Common/SuccessModal';
import { useNavigation } from '@react-navigation/native';

import ImagePicker from 'react-native-image-crop-picker';
import images from '../../utils/images';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import { useLoader } from '../../context/LoaderContext';
import fonts from '../../theme/fonts';
import { MEDICAL_DISCLAIMER, PRIVACY_POLICY_URL, TERMS_URL } from '../../config/legal';
import { normalizeEmail, normalizeText, validateEmail, validatePassword } from '../../utils/validation';
import { analyticsEvents } from '../../services/analyticsService';
import { recordError } from '../../services/crashService';
import { useThemedStyles } from '../../context/AppThemeContext';

export default function RegisterScreen() {
  const navigation = useNavigation();
  const { showLoader, hideLoader } = useLoader();
  const styles = useThemedStyles(createStyles);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profileImage, setProfileImage] = useState(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [isSuccessVisible, setIsSuccessVisible] = useState(false);
  useEffect(() => {
    if (!isSuccessVisible) return;
    const timer = setTimeout(() => navigation.replace('Login'), 2000);
    return () => clearTimeout(timer);
  }, [isSuccessVisible, navigation]);
  const [successTitle, setSuccessTitle] = useState('');

  /* ---------------- PICK IMAGE ---------------- */
  const pickImage = async () => {
    try {
      const image = await ImagePicker.openPicker({
        width: 300,
        height: 300,
        cropping: true,
        compressImageQuality: 0.7,
        mediaType: 'photo',
      });

      setProfileImage({
        uri: `file://${image.path}`,
        type: image.mime,
        name: `profile_${Date.now()}.jpg`,
      });
    } catch (e) {
    }
  };

  /* ---------------- REGISTER ---------------- */
  const handleRegister = async () => {
    if (submitting || isSuccessVisible) return;
    const safeName = normalizeText(name, 60);
    const safeEmail = normalizeEmail(email);
    const passwordError = validatePassword(password);

    if (!safeName) {
      showAlert({ title: 'Validation', message: 'Full name is required.' });
      return;
    }
    if (!validateEmail(safeEmail)) {
      showAlert({ title: 'Validation', message: 'Please enter a valid email address.' });
      return;
    }
    if (passwordError) {
      showAlert({ title: 'Validation', message: passwordError });
      return;
    }
    if (!consentChecked) {
      showAlert({ title: 'Consent required', message: 'Please accept Terms, Privacy Policy and Medical Disclaimer to continue.' });
      return;
    }

    try {
      setSubmitting(true);
      showLoader('Creating your account...');

      const formData = new FormData();
      formData.append('name', safeName);
      formData.append('email', safeEmail);
      formData.append('password', password);

      if (profileImage) {
        formData.append('profilePic', profileImage);
      }

      const res = await API.user.register(formData);

      hideLoader();
      setSubmitting(false);

      if (!res.success) {
        analyticsEvents.registerFailed('api_error');
        showAlert({ title: 'Registration Error', message: res.error || 'Registration failed' });
        return;
      }

      setIsSuccessVisible(true);
      setSuccessTitle(res?.data?.message || 'Account created successfully.');
      analyticsEvents.registerSuccess();

      clearInputs();
    } catch (err) {
      hideLoader();
      setSubmitting(false);
      analyticsEvents.registerFailed('exception');
      recordError(err, { area: 'register' });
      showAlert({ title: 'Error', message: 'Something went wrong. Please try again.' });
    }
  };

  const clearInputs = () => {
    setName('');
    setEmail('');
    setPassword('');
    setProfileImage(null);
    setConsentChecked(false);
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
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>
          Create a new account to get started
        </Text>

        {/* PROFILE IMAGE */}
        <TouchableOpacity style={styles.avatar} onPress={pickImage}>
          {profileImage ? (
            <Image source={{ uri: profileImage.uri }} style={styles.avatarImg} />
          ) : (
            <Image
              source={images.profile}
              style={{ width: wp(110), height: hp(90) }}
              resizeMode="contain"
            />
          )}
        </TouchableOpacity>

        <AppInput
          placeholder="Enter your full name"
          value={name}
          onChangeText={setName}
          type="profile"
          addStyleContainer={{ elevation: 2 }}
          label={'Full Name'}
        />

        <AppInput
          placeholder="Enter your email"
          value={email}
          onChangeText={setEmail}
          type="email"
          addStyleContainer={{ elevation: 2 }}
          label={'Email'}
        />

        <AppInput
          placeholder="Enter your password"
          type="password"
          value={password}
          onChangeText={setPassword}
          addStyleContainer={{ elevation: 2 }}
          label={'Password'}
        />

        <AppButton
          title="Create Account"
          onPress={handleRegister}
          addStyle={styles.primaryBtn}
          loading={submitting}
          disabled={submitting}
        />

        <TouchableOpacity style={styles.consentRow} onPress={() => setConsentChecked((prev) => !prev)}>
          <View style={[styles.checkbox, consentChecked ? styles.checkboxChecked : null]} />
          <Text style={styles.consentText}>I agree to Terms, Privacy Policy and understand this app is not medical advice.</Text>
        </TouchableOpacity>

        <View style={styles.linksRow}>
          <TouchableOpacity onPress={() => Linking.openURL(TERMS_URL)}>
            <Text style={styles.link}>Terms</Text>
          </TouchableOpacity>
          <Text style={styles.dot}>•</Text>
          <TouchableOpacity onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}>
            <Text style={styles.link}>Privacy</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.disclaimer}>{MEDICAL_DISCLAIMER}</Text>

        <TouchableOpacity
          style={styles.loginLinkWrap}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.loginLink}>
            Already have an account?{' '}
            <Text style={styles.link}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </View>

      {/* MODALS */}
      <SuccessModal
        visible={isSuccessVisible}
        title={successTitle}
        onClose={() => navigation.replace('Login')}
      />

    </KeyboardAvoidingView>
  );
}

/* ---------------- STYLES ---------------- */

const createStyles = (colors) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.blue2FF,
  },

  header: {
    height: hp(160),
    justifyContent: 'center',
    alignItems: 'center',
  },

  logo: {
    width: hp(160),
    height: hp(50),
    marginTop: hp(40),
  },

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
    marginBottom: hp(20),
    fontFamily: fonts.type.regular,
  },

  avatar: {
    width: wp(110),
    height: hp(110),
    backgroundColor: colors.whiteFF,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(5),
  },

  avatarImg: {
    width: wp(110),
    height: hp(90),
    borderRadius: 50,
  },

  primaryBtn: {
    backgroundColor: colors.blueTheme,
    height: hp(40),
    borderRadius: 8,
    marginTop: hp(10),
  },

  loginLinkWrap: {
    marginTop: hp(15),
    alignItems: 'center',
  },

  loginLink: {
    fontSize: fonts.size.font12,
    color: colors.grey71,
    fontFamily: fonts.type.regular,
  },

  link: {
    color: colors.blueTheme,
    fontFamily: fonts.type.semiBold,
  },
  consentRow: {
    marginTop: hp(10),
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1,
    borderColor: colors.grey71,
    borderRadius: 4,
    marginTop: 2,
    marginRight: 8,
  },
  checkboxChecked: {
    backgroundColor: colors.blueTheme,
    borderColor: colors.blueTheme,
  },
  consentText: {
    flex: 1,
    fontSize: fonts.size.font11,
    color: colors.grey71,
  },
  linksRow: {
    marginTop: hp(8),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: {
    marginHorizontal: 8,
    color: colors.grey71,
  },
  disclaimer: {
    marginTop: hp(8),
    textAlign: 'center',
    fontSize: fonts.size.font10,
    color: colors.grey71,
  },
});
