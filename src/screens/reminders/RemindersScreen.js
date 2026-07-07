import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
} from 'react-native';

import API from '../../api';
import AppInput from '../../components/Common/AppInput';
import AppDateTimePicker from '../../components/Common/AppDateTimePicker';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import { CustomActions } from '../../components/Common/customActions';
import { showAlert } from '../../context/AlertContext';
import notifee, { TriggerType, AndroidImportance } from '@notifee/react-native';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import DraggableFab from '../../components/DraggableFab';
import CardSkeleton from '../../components/Common/CardSkeleton';
import moment from 'moment';


/* ---------------- NOTIFICATION HELPERS ---------------- */

function normalizeFutureDate(dateString) {
  const selected = new Date(dateString);
  const now = new Date();

  if (selected.getTime() <= now.getTime() + 60 * 1000) {
    now.setMinutes(now.getMinutes() + 5);
    return now.toISOString();
  }
  return selected.toISOString();
}

async function requestNotificationPermission() {
  const settings = await notifee.requestPermission();
  if (settings.authorizationStatus < 1) {
    showAlert({
      title: 'Permission required',
      message: 'Please enable notifications to receive reminders.'
    });
    return false;
  }
  return true;
}

async function ensureChannel() {
  await notifee.createChannel({
    id: 'reminders',
    name: 'Reminders',
    sound: 'default',
    importance: AndroidImportance.HIGH,
  });
}

async function scheduleReminderNotification(reminder) {
  await ensureChannel();
  await notifee.createTriggerNotification(
    {
      id: reminder.id.toString(),
      title: reminder.title,
      body: reminder.description || 'Reminder',
      android: {
        channelId: 'reminders',
        pressAction: { id: 'default' },
      },
    },
    {
      type: TriggerType.TIMESTAMP,
      timestamp: new Date(reminder.remindAt).getTime(),
    }
  );
}

async function cancelReminderNotification(id) {
  await notifee.cancelNotification(id.toString());
}

async function syncReminderNotifications(list = []) {
  for (const reminder of list) {
    const remindAtMs = new Date(reminder.remindAt).getTime();
    const isFuture = remindAtMs > Date.now();

    if (reminder.isDone || !isFuture) {
      await cancelReminderNotification(reminder.id);
      continue;
    }

    await scheduleReminderNotification(reminder);
  }
}

/* ---------------- SCREEN ---------------- */

const RemindersScreen = () => {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [remindAt, setRemindAt] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [actionsVisible, setActionsVisible] = useState(false);
  const [selectedReminder, setSelectedReminder] = useState(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  /* ---------------- FETCH ---------------- */

  const fetchReminders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await API.reminders.get();
      if (res.success) {
        const data = res.data || [];
        setReminders(data);
        await syncReminderNotifications(data);
      } else {
        showAlert({ title: 'Error', message: res.error || 'Failed to fetch reminders' });
      }
    } catch (e) {
      showAlert({ title: 'Error', message: 'Something went wrong' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReminders();
  }, [fetchReminders]);

  /* ---------------- SAVE ---------------- */

  const onSave = async () => {
    if (!title.trim() || !remindAt) {
      showAlert({ title: 'Validation', message: 'Title and reminder time are required' });
      return;
    }

    try {
      const safeRemindAt = normalizeFutureDate(remindAt);
      const payload = { title, description, remindAt: safeRemindAt };

      let res;
      if (editingId) {
        await cancelReminderNotification(editingId);
        res = await API.reminders.update(editingId, payload);
      } else {
        res = await API.reminders.add(payload);
      }

      if (res.success) {
        const hasPermission = await requestNotificationPermission();
        if (hasPermission) {
          await scheduleReminderNotification(res.data);
        }
        resetModal();
        fetchReminders();
      } else {
        showAlert({ title: 'Error', message: res.error || 'Failed to save reminder' });
      }
    } catch (e) {
      showAlert({ title: 'Error', message: 'Something went wrong' });
    }
  };

  /* ---------------- DELETE ---------------- */

  const confirmDelete = (id) => {
    showAlert({
      title: 'Delete Reminder',
      message: 'Are you sure you want to delete this reminder?',
      isConfirmation: true,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: async () => {
        await cancelReminderNotification(id);
        await API.reminders.delete(id);
        fetchReminders();
      },
    });
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const startSelection = (item) => {
    setSelectionMode(true);
    setSelectedIds([item.id]);
  };

  const cancelSelection = () => {
    setSelectionMode(false);
    setSelectedIds([]);
  };

  const deleteSelectedReminders = () => {
    if (!selectedIds.length) return;

    showAlert({
      title: 'Delete Reminders',
      message: `Delete ${selectedIds.length} selected reminder(s)?`,
      isConfirmation: true,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: async () => {
        await Promise.all(
          selectedIds.map(async (id) => {
            await cancelReminderNotification(id);
            await API.reminders.delete(id);
          })
        );
        cancelSelection();
        fetchReminders();
      },
    });
  };

  /* ---------------- TOGGLE DONE ---------------- */

  const toggleDone = async (id, isDone) => {
    try {
      if (!isDone) {
        await cancelReminderNotification(id);
      }
      const res = await API.reminders.toggleDone(id);
      if (res.success) {
        if (res.data?.isDone === false) {
          const hasPermission = await requestNotificationPermission();
          const isFuture = new Date(res.data.remindAt).getTime() > Date.now();
          if (hasPermission && isFuture) {
            await scheduleReminderNotification(res.data);
          }
        }
        fetchReminders();
      } else {
        showAlert({ title: 'Error', message: res.error || 'Failed to toggle status' });
      }
    } catch (e) {
      showAlert({ title: 'Error', message: 'Something went wrong' });
    }
  };

  /* ---------------- RESET ---------------- */

  const resetModal = () => {
    setTitle('');
    setDescription('');
    setRemindAt('');
    setEditingId(null);
    setModalVisible(false);
  };

  return (
    <View style={styles.container}>
      <DraggableFab
        onPress={() => {
          resetModal();
          setModalVisible(true);
        }}
        topInset={hp(90)}
        bottomInset={hp(95)}
      />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {selectionMode ? `${selectedIds.length} selected` : 'All Reminders'}
        </Text>
        {selectionMode ? (
          <View style={styles.selectionActions}>
            <TouchableOpacity style={styles.selectionDeleteBtn} onPress={deleteSelectedReminders}>
              <Text style={styles.selectionDeleteText}>Delete</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.selectionCancelBtn} onPress={cancelSelection}>
              <Text style={styles.selectionCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {loading && reminders.length === 0 ? (
        <View style={{ marginTop: hp(10) }}>
          {[1, 2, 3].map(i => <CardSkeleton key={i} />)}
        </View>
      ) : reminders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No Reminders yet</Text>
        </View>
      ) : null}


      <FlatList
        data={reminders}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={fetchReminders}
            colors={[colors.blueTheme]}
          />
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            delayLongPress={300}
            onPress={() => {
              if (selectionMode) {
                toggleSelect(item.id);
              } else {
                setSelectedReminder(item);
                setActionsVisible(true);
              }
            }}
            onLongPress={() => {
              if (selectionMode) {
                toggleSelect(item.id);
              } else {
                startSelection(item);
              }
            }}
            style={[
              styles.reminderCard,
              selectionMode && selectedIds.includes(item.id) ? styles.reminderCardSelected : null,
              {
                borderLeftColor: item.isDone ? '#9CA3AF' : '#2563EB',
                opacity: item.isDone ? 0.5 : 1,
              },
            ]}
          >
            {selectionMode ? (
              <View style={styles.checkWrap}>
                <Text style={styles.checkMark}>{selectedIds.includes(item.id) ? '✓' : ''}</Text>
              </View>
            ) : null}
            <View style={styles.remindAtRow}>
              <Text style={styles.remindAtDate}>
                {new Date(item.remindAt).toLocaleDateString()}
              </Text>

              <Text style={styles.remindAtTime}>
                {new Date(item.remindAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </View>


            <Text style={styles.title}>{item.title}</Text>

            {item.description ? (
              <Text style={styles.description}>{item.description}</Text>
            ) : null}

            <TouchableOpacity
              onPress={() => toggleDone(item.id, item.isDone)}
              style={styles.markDoneBtn}
            >
              <Text
                style={[
                  styles.markDoneText,
                  { color: item.isDone ? '#F59E0B' : '#16A34A' },
                ]}
              >
                {item.isDone ? 'Mark as not done' : 'Mark as done'}
              </Text>
            </TouchableOpacity>
          </TouchableOpacity>
        )}
      />

      {loading && reminders.length > 0 && <ActivityIndicator />}

      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={modalStyles.overlay}>
          <View style={modalStyles.modal}>
            <Text style={modalStyles.title}>
              {editingId ? 'Edit Reminder' : 'Add Reminder'}
            </Text>

            <AppInput placeholder={'Add Title'} label="Title" value={title} onChangeText={setTitle} />
            <AppInput
              placeholder={'Add Description'}
              label="Description"
              value={description}
              onChangeText={setDescription}
            />
            <AppDateTimePicker
              label="Remind at"
              value={remindAt}
              onChange={setRemindAt}
              minDate={moment().toDate()}
              maxDate={moment().add(1, 'month').toDate()}
            />

            <View style={modalStyles.footer}>
              <TouchableOpacity style={modalStyles.cancelBtn} onPress={resetModal}>
                <Text style={modalStyles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={modalStyles.saveBtn} onPress={onSave}>
                <Text style={modalStyles.saveText}>Save Reminder</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <CustomActions
        visible={actionsVisible}
        title="Reminder Actions"
        onCancel={() => {
          setActionsVisible(false);
          setSelectedReminder(null);
        }}
        options={[
          {
            label: 'Edit',
            onPress: () => {
              setActionsVisible(false);
              setEditingId(selectedReminder.id);
              setTitle(selectedReminder.title);
              setDescription(selectedReminder.description || '');
              setRemindAt(selectedReminder.remindAt);
              setModalVisible(true);
            },
          },
          {
            label: 'Delete',
            destructive: true,
            onPress: () => {
              setActionsVisible(false);
              confirmDelete(selectedReminder.id);
            },
          },
        ]}
      />
    </View>
  );
};

export default RemindersScreen;

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: { flex: 1, padding: hp(14), backgroundColor: colors.backgroundF5F7 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: hp(20), alignItems: 'center' },
  headerTitle: { fontSize: fonts.size.font18, fontFamily: fonts.type.medium },
  selectionActions: { flexDirection: 'row', alignItems: 'center' },
  selectionDeleteBtn: {
    backgroundColor: colors.redCancel,
    borderRadius: hp(12),
    paddingHorizontal: wp(10),
    paddingVertical: hp(6),
    marginRight: wp(8),
  },
  selectionDeleteText: { color: colors.whiteFF, fontSize: fonts.size.font12, fontFamily: fonts.type.semiBold },
  selectionCancelBtn: {
    borderWidth: 1,
    borderColor: colors.greyD1,
    borderRadius: hp(12),
    paddingHorizontal: wp(10),
    paddingVertical: hp(6),
    backgroundColor: colors.whiteFF,
  },
  selectionCancelText: { color: colors.grey71, fontSize: fonts.size.font12, fontFamily: fonts.type.medium },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { marginBottom: hp(20), color: colors.grey71, fontSize: fonts.size.font16, fontFamily: fonts.type.semiBold },
  reminderCard: {
    backgroundColor: colors.whiteFF,
    padding: hp(14),
    borderRadius: 16,
    marginBottom: hp(12),
    borderLeftWidth: 5,
    elevation: 4,
    borderWidth: 0.2,
    borderColor: colors.greyD1,
  },
  reminderCardSelected: {
    borderColor: colors.blueTheme,
    borderWidth: 1,
    backgroundColor: '#EFF6FF',
  },
  checkWrap: {
    position: 'absolute',
    top: hp(10),
    right: wp(10),
    width: hp(20),
    height: hp(20),
    borderRadius: hp(10),
    borderWidth: 2,
    borderColor: colors.blueTheme,
    backgroundColor: colors.whiteFF,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { color: colors.blueTheme, fontSize: fonts.size.font10, fontFamily: fonts.type.bold },
  remindAt: { fontFamily: fonts.type.regular, color: colors.blue256 },
  remindAtRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(6),
  },

  remindAtDate: {
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font14,
    color: colors.blue256,
  },

  remindAtTime: {
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font14,
    color: colors.blue256,
  },

  title: { fontSize: fonts.size.font15, fontFamily: fonts.type.bold, marginTop: hp(4) },
  description: { color: colors.slate500, marginTop: hp(4) },
  markDoneBtn: { alignSelf: 'flex-end', marginTop: hp(8) },
  markDoneText: { fontFamily: fonts.type.semiBold, fontSize: fonts.size.font14 },
});

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: wp(20) },
  modal: { backgroundColor: colors.whiteFF, borderRadius: hp(20), padding: wp(20) },
  title: { fontSize: fonts.size.font18, fontFamily: fonts.type.bold, marginBottom: hp(16) },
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
