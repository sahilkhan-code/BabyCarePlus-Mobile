import React, { useCallback, useState } from 'react';
import { AppState, Platform, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import notifee from '@notifee/react-native';
import { alarmAccess } from '../../services/timedAlerts';
import { showAlert } from '../../context/AlertContext';

export default function AlarmAccessNotice({ channel }) {
  const [issue, setIssue] = useState(null);
  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android') return;
    let active = true;
    const check = async () => {
      try {
        const { exact, notifications } = await alarmAccess();
        const blocked = notifications && channel && await notifee.isChannelBlocked(channel);
        if (!active) return;
        if (!notifications) setIssue('notifications');
        else if (blocked) setIssue('channel');
        else setIssue(exact ? null : 'alarm');
      } catch {
        if (active) setIssue('unknown');
      }
    };
    check();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') check();
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, [channel]));

  if (!issue) return null;
  const open = async () => {
    try {
      if (issue === 'alarm') await notifee.openAlarmPermissionSettings();
      else await notifee.openNotificationSettings(issue === 'channel' ? channel : undefined);
    } catch {
      showAlert({ title: 'Check Android settings', message: 'Allow notifications and Alarms & reminders for this app.' });
    }
  };
  const message = {
    alarm: 'Alerts may arrive late. Allow Alarms & reminders.',
    channel: 'This alert category is off. Enable it in Android settings.',
    notifications: 'Notifications are off. Enable them in Android settings.',
    unknown: 'Unable to verify alerts. Check Android settings.',
  }[issue];
  return (
    <TouchableOpacity accessibilityRole="button" style={styles.notice} onPress={open}>
      <Text style={styles.text}>{message}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  notice: { padding: 12, marginVertical: 8, borderRadius: 8, backgroundColor: '#FFF0D4' },
  text: { fontSize: 14, fontWeight: '600', color: '#714000' },
});
