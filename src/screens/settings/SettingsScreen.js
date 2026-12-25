import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  ScrollView,
  Linking,
  Modal,
  Share,
} from 'react-native';
import AlarmAccessNotice from '../../components/Common/AlarmAccessNotice';

import { useConnectivity } from '../../context/ConnectivityContext';
import { AuthContext } from '../../context/AuthContext';
import { authenticateBiometric } from '../../services/biometric';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { setLocalAlerts } from '../../services/localAlerts';
import { syncNotificationState } from '../../services/notificationSyncService';
import ChangePinModal from '../lock/ChangePinModal';
import { showAlert } from '../../context/AlertContext';
import { useFocusEffect } from '@react-navigation/native';
import API from '../../api';
import { syncFcmTokenToBackend } from '../../services/firebaseMessagingService';

import ContactUsModal from '../contactUS/ContactUS';
import FeatureRequestModal from '../contactUS/RequestFeature';
import { ACCOUNT_DELETION_URL, MEDICAL_DISCLAIMER, PRIVACY_POLICY_URL, TERMS_URL } from '../../config/legal';
import AppInput from '../../components/Common/AppInput';
import AppButton from '../../components/Common/AppButton';
import { recordError } from '../../services/crashService';
import { getPin } from '../../services/appLockStorage';
import { useAppTheme } from '../../context/AppThemeContext';
import { isViewerForChild } from '../../utils/childPermissions';

export default function SettingsScreen() {
  const { pendingCount, retrySync, isSyncing, isOnline } = useConnectivity();
  const { appLockEnabled, setAppLockEnabled, biometricEnabled, enableBiometric, token, logout, activeChild } =
    useContext(AuthContext);
  const isViewer = activeChild ? isViewerForChild(activeChild) : false;
  const { colors, themeMode, setThemeMode, resolvedMode } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [loading, setLoading] = useState(false);
  const [changePinVisible, setChangePinVisible] = useState(false);
  const [hasPin, setHasPin] = useState(false);

  const [updatingNotifications, setUpdatingNotifications] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const [contactVisible, setContactVisible] = useState(false);
  const [featureVisible, setFeatureVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  const refreshPinState = useCallback(async () => {
    const storedPin = await getPin();
    setHasPin(!!storedPin);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshPinState();
    }, [refreshPinState]),
  );

  /* ---------------- BIOMETRIC TOGGLE ---------------- */

  const toggleBiometric = async (value) => {
    if (!appLockEnabled) {
      showAlert({
        title: 'Enable App Lock first',
        message: 'Turn on App Lock to use biometric unlock.',
      });
      return;
    }

    if (value) {
      setLoading(true);
      const ok = await authenticateBiometric();
      setLoading(false);

      if (!ok) {
        showAlert({ title: 'Biometric authentication failed' });
        return;
      }
    }

    await enableBiometric(value);
  };

  const toggleAppLock = async (value) => {
    if (value) {
      await setAppLockEnabled(true);
      await refreshPinState();
      return;
    }

    await setAppLockEnabled(false);
    await enableBiometric(false);
  };

  /* ---------------- NOTIFICATIONS TOGGLE ---------------- */

  const loadPreferences = async () => {
    const res = await API.user.getPreferences();
    if (res.success) {
      setNotificationsEnabled(
        res.data?.notificationsEnabled ?? true
      );
    }
  };

  useEffect(() => {
    if (token) {
      loadPreferences();
    }
  }, [token]);

  const toggleNotifications = async (value) => {
    if (updatingNotifications) return;
    if (!token) {
      showAlert({
        title: 'Please login',
        message: 'Login is required to update notification settings.',
      });
      return;
    }

    setUpdatingNotifications(true);
    setNotificationsEnabled(value);
    const res = await API.user.updatePreferences({
      notificationsEnabled: value,
    }).catch(() => ({ success: false }));

    if (!res.success) {
      setUpdatingNotifications(false);
      setNotificationsEnabled(!value);
      showAlert({
        title: 'Update failed',
        message: res.error || 'Could not update notifications setting.',
      });
      return;
    }

    try {
      await setLocalAlerts(value);
      if (value) {
        syncFcmTokenToBackend();
        await syncNotificationState({ force: true });
      }
    } catch {
      showAlert({ title: 'Settings saved', message: 'Could not update local alarms. Check device notifications.' });
    } finally {
      setUpdatingNotifications(false);
    }
  };

  /* ---------------- CHANGE PIN ---------------- */

  const goToChangePin = () => {
    if (!hasPin) {
      showAlert({
        title: 'PIN not set',
        message: 'Set a 4-digit PIN first.',
      });
      return;
    }
    setChangePinVisible(true);
  };

  /* ---------------- ABOUT ---------------- */

  const showAbout = () => {
    showAlert({
      title: 'BabyCare+',
      message: 'Version 1.0.0\n\nA smart growth & care tracker for your child.\nBuilt By OpsRiver Technologies.'
    });
  };

  const openExternal = async (url) => {
    try {
      const canOpen = await Linking.canOpenURL(url);
      if (!canOpen) {
        showAlert({ title: 'Link unavailable', message: 'Unable to open link right now.' });
        return;
      }
      Linking.openURL(url);
    } catch (err) {
      recordError(err, { area: 'settings_open_link' });
      showAlert({ title: 'Error', message: 'Unable to open link.' });
    }
  };

  const onDeleteAccount = async () => {
    if (deleteLoading) return;
    if (deleteText.trim().toUpperCase() !== 'DELETE') {
      showAlert({ title: 'Confirmation required', message: 'Please type DELETE to confirm account deletion.' });
      return;
    }

    try {
      setDeleteLoading(true);
      const res = await API.user.deleteAccount(deleteText.trim());
      setDeleteLoading(false);
      if (!res.success) {
        showAlert({ title: 'Delete failed', message: res.error || 'Could not delete account.' });
        return;
      }
      setDeleteModalVisible(false);
      showAlert({
        title: 'Account deleted',
        message: 'Your account and related data have been permanently deleted.',
      });
      await logout({ localOnly: true, deleted: true });
    } catch (err) {
      setDeleteLoading(false);
      recordError(err, { area: 'settings_delete_account' });
      showAlert({ title: 'Delete failed', message: 'Something went wrong while deleting account.' });
    }
  };

  const handleDataExport = async () => {
    try {
      setLoading(true);
      const res = await API.user.exportData();
      setLoading(false);
      if (!res.success) {
        showAlert({ title: 'Export failed', message: res.error || 'Could not export your data.' });
        return;
      }

      const jsonStr = JSON.stringify(res.data, null, 2);
      await Share.share({
        message: jsonStr,
        title: 'BabyCarePlus Data Export',
      });
    } catch (err) {
      setLoading(false);
      recordError(err, { area: 'settings_export_data' });
      showAlert({ title: 'Export failed', message: 'Something went wrong while exporting data.' });
    }
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={styles.container} contentContainerStyle={{ flexGrow: 1, paddingBottom: hp(30) }}>

      {/* 🔐 SECURITY */}
      {pendingCount > 0 && (
        <View style={styles.card}>
          <Text style={styles.label}>Pending changes ({pendingCount})</Text>
          <Text style={styles.hint}>These changes are saved on this device. Check your connection and access before retrying.</Text>
          <TouchableOpacity accessibilityRole="button" disabled={!isOnline || isSyncing} onPress={retrySync}>
            <Text style={styles.label}>{!isOnline ? 'Offline' : isSyncing ? 'Syncing...' : 'Retry sync'}</Text>
          </TouchableOpacity>
        </View>
      )}
      <Text style={styles.sectionTitle}>Security</Text>

      <ChangePinModal
        visible={changePinVisible}
        onClose={() => {
          setChangePinVisible(false);
          refreshPinState();
        }}
      />

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Icon name="lock-outline" size={22} color={colors.blueTheme} />
            <Text style={styles.label}>App Lock</Text>
          </View>

          <Switch
            value={appLockEnabled}
            onValueChange={toggleAppLock}
            trackColor={{ false: colors.grey6A, true: colors.blueTheme }}
            thumbColor={appLockEnabled ? colors.blueTheme : colors.grey6A}
          />
        </View>

        <Text style={styles.hint}>
          Keep app lock off by default. Turn it on to require PIN at app open.
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Icon name="fingerprint" size={22} color={colors.blueTheme} />
            <Text style={styles.label}>Biometric Unlock</Text>
          </View>

          <Switch
            value={biometricEnabled}
            onValueChange={toggleBiometric}
            disabled={loading || !appLockEnabled}
            trackColor={{ false: colors.grey6A, true: colors.blueTheme }}
            thumbColor={biometricEnabled ? colors.blueTheme : colors.grey6A}
          />
        </View>

        <Text style={styles.hint}>
          Use fingerprint or face unlock for faster access when App Lock is on.
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.card, (!appLockEnabled || !hasPin) ? styles.cardDisabled : null]}
        onPress={goToChangePin}
        disabled={!appLockEnabled || !hasPin}
      >
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Icon name="lock-reset" size={22} color={colors.green} />
            <Text style={styles.label}>Change Security PIN</Text>
          </View>
          <Icon name="chevron-right" size={22} color={colors.grey6A} />
        </View>
        <Text style={styles.hint}>
          {!appLockEnabled
            ? 'Enable App Lock to change PIN.'
            : hasPin
              ? 'Update your app unlock PIN.'
              : 'Set a PIN first to enable this option.'}
        </Text>
      </TouchableOpacity>

      <Text style={[styles.sectionTitle, styles.mt]}>Notifications</Text>

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Icon name="bell-ring-outline" size={22} color={colors.blueTheme} />
            <Text style={styles.label}>Enable Notifications</Text>
          </View>

          <Switch
            value={notificationsEnabled}
            disabled={updatingNotifications}
            onValueChange={toggleNotifications}
            trackColor={{ false: colors.grey6A, true: colors.blueTheme }}
            thumbColor={notificationsEnabled ? colors.blueTheme : colors.grey6A}
          />
        </View>

        <Text style={styles.hint}>
          Vaccine reminders, growth updates and alerts.
        </Text>
        {notificationsEnabled ? <AlarmAccessNotice /> : null}
      </View>

      {!isViewer ? (
        <>
          <Text style={[styles.sectionTitle, styles.mt]}>Appearance</Text>
          <View style={styles.card}>
            <Text style={styles.hint}>Choose how BabyCare+ looks across the app.</Text>
            <View style={styles.segmentRow}>
              <TouchableOpacity
                style={[styles.segmentBtn, themeMode === 'light' && styles.segmentBtnActive]}
                onPress={() => setThemeMode('light')}
              >
                <Text style={[styles.segmentText, themeMode === 'light' && styles.segmentTextActive]}>
                  Light
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segmentBtn, themeMode === 'dark' && styles.segmentBtnActive]}
                onPress={() => setThemeMode('dark')}
              >
                <Text style={[styles.segmentText, themeMode === 'dark' && styles.segmentTextActive]}>
                  Dark
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segmentBtn, themeMode === 'system' && styles.segmentBtnActive]}
                onPress={() => setThemeMode('system')}
              >
                <Text style={[styles.segmentText, themeMode === 'system' && styles.segmentTextActive]}>
                  System
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.hint, styles.modeHint]}>
              Current mode: {resolvedMode === 'dark' ? 'Dark' : 'Light'}
            </Text>
          </View>

          <Text style={[styles.sectionTitle, styles.mt]}>Support</Text>

          <TouchableOpacity style={styles.card} onPress={() => setContactVisible(true)}>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <Icon name="message-text-outline" size={22} color={colors.green} />
                <Text style={styles.label}>Contact Us</Text>
              </View>
              <Icon name="chevron-right" size={22} color={colors.grey6A} />
            </View>
            <Text style={styles.hint}>Get help or report an issue.</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.card} onPress={() => setFeatureVisible(true)}>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <Icon name="lightbulb-on-outline" size={22} color={colors.orange} />
                <Text style={styles.label}>Request a Feature</Text>
              </View>
              <Icon name="chevron-right" size={22} color={colors.grey6A} />
            </View>
            <Text style={styles.hint}>Suggest new ideas or improvements.</Text>
          </TouchableOpacity>

          <Text style={[styles.sectionTitle, styles.mt]}>About</Text>

          <TouchableOpacity style={styles.card} onPress={showAbout}>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <Icon name="information-outline" size={22} color={colors.blueTheme} />
                <Text style={styles.label}>About BabyCare+</Text>
              </View>
              <Text style={styles.versionText}>v1.0.0</Text>
            </View>
            <Text style={styles.hint}>App version & information.</Text>
          </TouchableOpacity>

          <Text style={[styles.sectionTitle, styles.mt]}>Trust & Safety</Text>
          <View style={styles.card}>
            <Text style={styles.hint}>{MEDICAL_DISCLAIMER}</Text>
            <Text style={[styles.hint, { marginTop: hp(8) }]}>
              We use child activity data only to generate reminders, timelines and insights inside your account.
            </Text>
          </View>
          <TouchableOpacity style={styles.card} onPress={() => openExternal(TERMS_URL)}>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <Icon name="file-document-outline" size={22} color={colors.blueTheme} />
                <Text style={styles.label}>Terms of Service</Text>
              </View>
              <Icon name="open-in-new" size={20} color={colors.grey6A} />
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.card} onPress={() => openExternal(PRIVACY_POLICY_URL)}>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <Icon name="shield-lock-outline" size={22} color={colors.blueTheme} />
                <Text style={styles.label}>Privacy Policy</Text>
              </View>
              <Icon name="open-in-new" size={20} color={colors.grey6A} />
            </View>
          </TouchableOpacity>
        </>
      ) : null}

      <Text style={[styles.sectionTitle, styles.mt]}>Account</Text>
      <TouchableOpacity style={styles.card} onPress={handleDataExport}>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Icon name="download" size={22} color={colors.blueTheme} />
            <Text style={styles.label}>Export Personal Data</Text>
          </View>
          <Icon name="chevron-right" size={22} color={colors.grey6A} />
        </View>
        <Text style={styles.hint}>Download a copy of all your baby logs and account details.</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.card} onPress={() => setDeleteModalVisible(true)}>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Icon name="delete-alert-outline" size={22} color={colors.redCancel} />
            <Text style={styles.label}>Delete Account</Text>
          </View>
          <Icon name="chevron-right" size={22} color={colors.grey6A} />
        </View>
        <Text style={styles.hint}>Permanently remove your account and all data.</Text>
      </TouchableOpacity>
      {!isViewer ? (
        <TouchableOpacity style={styles.card} onPress={() => openExternal(ACCOUNT_DELETION_URL)}>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <Icon name="web" size={22} color={colors.blueTheme} />
              <Text style={styles.label}>Account Deletion Web Page</Text>
            </View>
            <Icon name="open-in-new" size={20} color={colors.grey6A} />
          </View>
          <Text style={styles.hint}>Use this URL for Play Store account deletion requirement.</Text>
        </TouchableOpacity>
      ) : null}

      {/* ➕ MODALS */}
      <ContactUsModal
        visible={contactVisible}
        onClose={() => setContactVisible(false)}
      />

      <FeatureRequestModal
        visible={featureVisible}
        onClose={() => setFeatureVisible(false)}
      />

      <Modal visible={deleteModalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Delete Account</Text>
            <Text style={styles.hint}>This action is irreversible. Type DELETE to confirm.</Text>
            <AppInput
              value={deleteText}
              onChangeText={setDeleteText}
              placeholder="Type DELETE"
              addStyleContainer={styles.deleteInput}
            />
            <View style={styles.deleteActions}>
              <AppButton
                title="Cancel"
                onPress={() => {
                  setDeleteText('');
                  setDeleteModalVisible(false);
                }}
                addStyle={[styles.deleteBtn, styles.deleteCancel]}
              />
              <AppButton
                title="Delete"
                onPress={onDeleteAccount}
                loading={deleteLoading}
                disabled={deleteLoading}
                addStyle={[styles.deleteBtn, styles.deleteDanger]}
              />
            </View>
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
}

/* ---------------- STYLES (UNCHANGED) ---------------- */

const createStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundF5F7,
    padding: wp(20),
  },
  sectionTitle: {
    fontSize: fonts.size.font18,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
    marginBottom: hp(12),
  },
  mt: {
    marginTop: hp(24),
  },
  card: {
    backgroundColor: colors.whiteFF,
    borderRadius: 14,
    padding: wp(16),
    borderWidth: 0.3,
    borderColor: colors.greyD1,
    elevation: 2,
    marginBottom: hp(12),
  },
  cardDisabled: {
    opacity: 0.6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    fontSize: fonts.size.font16,
    fontFamily: fonts.type.regular,
    color: colors.black34,
    marginLeft: wp(12),
  },
  hint: {
    fontSize: fonts.size.font12,
    color: colors.grey6A,
    marginTop: hp(8),
  },
  versionText: {
    fontSize: fonts.size.font12,
    color: colors.grey6A,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.whiteFF,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: wp(20),
    paddingBottom: hp(28),
  },
  deleteInput: {
    marginTop: hp(10),
    marginBottom: hp(10),
  },
  deleteActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  deleteBtn: {
    width: '48%',
  },
  deleteCancel: {
    backgroundColor: colors.grey6A,
  },
  deleteDanger: {
    backgroundColor: colors.redCancel,
  },
  segmentRow: {
    marginTop: hp(12),
    flexDirection: 'row',
    gap: wp(8),
  },
  segmentBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.greyD1,
    backgroundColor: colors.cardAlt || colors.whiteFF,
    paddingVertical: hp(10),
    alignItems: 'center',
  },
  segmentBtnActive: {
    borderColor: colors.blueTheme,
    backgroundColor: colors.blue2FF,
  },
  segmentText: {
    color: colors.grey6A,
    fontSize: fonts.size.font13,
    fontFamily: fonts.type.medium,
  },
  segmentTextActive: {
    color: colors.blueTheme,
    fontFamily: fonts.type.semiBold,
  },
  modeHint: {
    marginTop: hp(10),
  },
});
