import React, { useCallback, useContext, useRef, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import moment from 'moment';
import { getStatusLabel } from '../utils/medicineTimeUtils';
import { confirmEarlyDose } from '../utils/confirmEarlyDose';
import { AuthContext } from '../context/AuthContext';
import { showAlert } from '../context/AlertContext';
import { canEditChildData } from '../utils/childPermissions';
import medicineApi from '../api/medicineApi';
import { cancelDoseAlerts } from '../services/medicineNotificationService';
import { colors, radius } from '../constants/medicineColors';
import fonts from '../theme/fonts';
import { hp, wp } from '../components/Common/HeightWidthRation';

const statusColors = {
  TAKEN: colors.mintDark,
  MISSED: colors.red,
  UPCOMING: colors.blue,
  SKIPPED: colors.orange,
};

const statusFilters = ['ALL', 'TAKEN', 'MISSED', 'UPCOMING', 'SKIPPED'];

export default function MedicineHistoryScreen({ route }) {
  const { activeChild } = useContext(AuthContext);
  const routeMedicineId = route?.params?.medicineId || '';
  const canEdit = canEditChildData(activeChild);
  const [filtered, setItems] = useState([]);
  const [nextPage, setNextPage] = useState(null);
  const [saving, setSaving] = useState(false);
  const request = useRef(0);
  const updating = useRef(false);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [editingId, setEditingId] = useState('');
  const [draftNote, setDraftNote] = useState('');

  const load = useCallback(async (page = 1) => {
    if (!activeChild?.id) return;
    const id = ++request.current;
    setLoading(true);
    try {
      const res = await medicineApi.getHistory(activeChild.id, page, statusFilter, routeMedicineId);
      if (id !== request.current) return;
      if (res?.success) {
        const data = res.data.data;
        setItems(previous => page === 1 ? data.items : [...previous, ...data.items]);
        setNextPage(page < data.totalPages ? page + 1 : null);
      } else {
        showAlert({ title: 'History Error', message: res?.error || 'Failed to load medicine history.' });
      }
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, [activeChild?.id, statusFilter, routeMedicineId]);

  useFocusEffect(
    useCallback(() => {
      setItems([]);
      setNextPage(null);
      setEditingId('');
      load();
      return () => { request.current += 1; };
    }, [load])
  );

  const clearDose = async item => {
    try {
      await cancelDoseAlerts(item.id);
    } catch {
      showAlert({ title: 'Dose updated', message: 'The previous alarm may still be active on this phone.' });
    }
    load();
  };

  const applyStatus = async (item, nextStatus) => {
    if (!canEdit || updating.current || item.status === nextStatus) return;
    updating.current = true;
    try {
      if (!await confirmEarlyDose(item, nextStatus, item.medicine?.name, activeChild?.name)) return;
      const payload = { status: nextStatus, expectedStatus: item.status, expectedScheduledAt: item.scheduledAt };
      if (nextStatus === 'TAKEN') {
        payload.givenAt = new Date().toISOString();
      }
      const res = await medicineApi.updateDose(item.id, payload);
      if (!res?.success) {
        if (res?.status === 409) load();
        showAlert({ title: 'Update Failed', message: res?.error || 'Unable to update status.' });
        return;
      }
      await clearDose(item);
    } finally {
      updating.current = false;
    }
  };

  const saveNote = async (item) => {
    if (!canEdit || saving) return;
    setSaving(true);
    const res = await medicineApi.updateDose(item.id, {
      notes: draftNote.trim() || null,
    }).finally(() => setSaving(false));
    if (!res?.success) {
      showAlert({ title: 'Update Failed', message: res?.error || 'Unable to save note.' });
      return;
    }
    setEditingId('');
    setDraftNote('');
    load();
  };

  const deleteItem = async (item) => {
    showAlert({
      title: 'Delete Dose History',
      message: 'This action will permanently remove this timeline entry.',
      isConfirmation: true,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: async () => {
        const res = await medicineApi.deleteDose(item.id);
        if (!res?.success) {
          showAlert({
            title: 'Delete Failed',
            message: res?.error || 'Delete endpoint not available on server for this item.',
          });
          return;
        }
        await clearDose(item);
      },
    });
  };

  const renderItem = ({ item, index }) => {
    const prev = filtered[index - 1];
    const dayLabel = moment(item.scheduledAt).format('ddd, MMM D');
    const prevDay = prev ? moment(prev.scheduledAt).format('ddd, MMM D') : '';
    const showDay = dayLabel !== prevDay;
    const rowColor = statusColors[item.status] || colors.t3;

    return (
      <View>
        {showDay ? <Text style={styles.dayLabel}>{dayLabel}</Text> : null}
        <View style={styles.row}>
          <View style={styles.rowTop}>
            <View style={styles.timeWrap}>
              <Text style={styles.timeText}>{moment(item.scheduledAt).format('h:mm A')}</Text>
              <Text style={styles.nameText}>{item?.medicine?.name || 'Medicine'}</Text>
            </View>
            <View style={[styles.statusPill, { backgroundColor: `${rowColor}22` }]}>
              <Text style={[styles.statusText, { color: rowColor }]}>{getStatusLabel(item.status).toUpperCase()}</Text>
            </View>
          </View>

          <Text style={styles.metaText}>
            {item?.medicine?.reason || 'Dose'} | {item?.medicine?.dosageAmount || '-'} {item?.medicine?.dosageUnit || ''}
          </Text>
          {item?.givenAt ? <Text style={styles.metaText}>Given: {moment(item.givenAt).format('MMM D, h:mm A')}</Text> : null}
          {item?.givenBy ? <Text style={styles.metaText}>Given by: {item.givenBy}</Text> : null}
          {item?.notes ? <Text style={styles.noteText}>Note: {item.notes}</Text> : null}

          {canEdit ? <View style={styles.actionRow}>
            <TouchableOpacity style={styles.btn} onPress={() => applyStatus(item, 'TAKEN')}>
              <Text style={styles.btnText}>Mark Taken</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btn} onPress={() => applyStatus(item, 'SKIPPED')}>
              <Text style={styles.btnText}>Skip</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.btn}
              onPress={() => {
                setEditingId(item.id);
                setDraftNote(item?.notes || '');
              }}
            >
              <Text style={styles.btnText}>Edit Note</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnDanger} onPress={() => deleteItem(item)}>
              <Text style={styles.btnDangerText}>Delete</Text>
            </TouchableOpacity>
          </View> : null}

          {canEdit && editingId === item.id ? (
            <View style={styles.noteEditor}>
              <TextInput
                style={styles.noteInput}
                value={draftNote}
                onChangeText={setDraftNote}
                placeholder="Add or edit note"
                placeholderTextColor={colors.t3}
              />
              <View style={styles.noteEditorActions}>
                <TouchableOpacity style={styles.noteSecondaryBtn} onPress={() => setEditingId('')}>
                  <Text style={styles.noteSecondaryText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.notePrimaryBtn} disabled={saving} onPress={() => saveNote(item)}>
                  <Text style={styles.notePrimaryText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Medicine Timeline</Text>
        {routeMedicineId ? (
          <Text style={styles.subTitle}>Filtered by selected medicine</Text>
        ) : (
          <Text style={styles.subTitle}>All medicine history</Text>
        )}
        <TouchableOpacity style={styles.downloadBtn} disabled>
          <Text style={styles.downloadText}>Download Timeline (Soon)</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterRow}>
        {statusFilters.map((status) => {
          const active = status === statusFilter;
          return (
            <TouchableOpacity
              key={status}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setStatusFilter(status)}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>{getStatusLabel(status).toUpperCase()}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        contentContainerStyle={styles.list}
        data={filtered}
        keyboardShouldPersistTaps="handled"
        ListFooterComponent={nextPage ? (
          <TouchableOpacity disabled={loading} onPress={() => load(nextPage)} style={styles.btn}>
            <Text style={styles.btnText}>Load more</Text>
          </TouchableOpacity>
        ) : null}
        keyExtractor={(it) => String(it.id)}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => load()} />}
        ListEmptyComponent={loading ? null : <Text style={styles.empty}>No medicine history found for this filter.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: wp(16),
    paddingVertical: hp(12),
  },
  title: {
    color: colors.t1,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font20,
  },
  subTitle: {
    marginTop: hp(3),
    color: colors.t3,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font11,
  },
  downloadBtn: {
    alignSelf: 'flex-start',
    marginTop: hp(8),
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
    paddingHorizontal: wp(10),
    paddingVertical: hp(6),
  },
  downloadText: {
    color: colors.t3,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: wp(12),
    paddingTop: hp(10),
  },
  filterChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
    paddingHorizontal: wp(10),
    paddingVertical: hp(6),
    marginRight: wp(6),
    marginBottom: hp(6),
  },
  filterChipActive: {
    borderColor: colors.blue,
    backgroundColor: colors.blueLight,
  },
  filterText: {
    color: colors.t2,
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font10,
  },
  filterTextActive: {
    color: colors.blue,
    fontFamily: fonts.type.semiBold,
  },
  list: {
    paddingHorizontal: wp(12),
    paddingBottom: hp(18),
  },
  dayLabel: {
    marginTop: hp(10),
    marginBottom: hp(5),
    color: colors.t3,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font11,
    textTransform: 'uppercase',
  },
  row: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: wp(11),
    paddingVertical: hp(10),
    marginBottom: hp(8),
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeWrap: {
    flex: 1,
    marginRight: wp(8),
  },
  timeText: {
    color: colors.t3,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
  },
  nameText: {
    marginTop: hp(2),
    color: colors.t1,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font14,
  },
  statusPill: {
    borderRadius: radius.sm,
    paddingHorizontal: wp(8),
    paddingVertical: hp(4),
  },
  statusText: {
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
  },
  metaText: {
    marginTop: hp(4),
    color: colors.t2,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font11,
  },
  noteText: {
    marginTop: hp(4),
    color: colors.t1,
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font11,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(9),
  },
  btn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: wp(9),
    paddingVertical: hp(6),
    marginRight: wp(6),
    marginBottom: hp(6),
    backgroundColor: colors.white,
  },
  btnText: {
    color: colors.t2,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
  },
  btnDanger: {
    borderWidth: 1,
    borderColor: colors.red,
    borderRadius: radius.sm,
    paddingHorizontal: wp(9),
    paddingVertical: hp(6),
    marginRight: wp(6),
    marginBottom: hp(6),
    backgroundColor: colors.redLight,
  },
  btnDangerText: {
    color: colors.red,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
  },
  noteEditor: {
    marginTop: hp(6),
  },
  noteInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
    paddingHorizontal: wp(10),
    paddingVertical: hp(8),
    color: colors.t1,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font12,
  },
  noteEditorActions: {
    marginTop: hp(6),
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  noteSecondaryBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: wp(10),
    paddingVertical: hp(6),
    marginRight: wp(6),
    backgroundColor: colors.white,
  },
  noteSecondaryText: {
    color: colors.t2,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
  },
  notePrimaryBtn: {
    borderWidth: 1,
    borderColor: colors.blue,
    borderRadius: radius.sm,
    paddingHorizontal: wp(10),
    paddingVertical: hp(6),
    backgroundColor: colors.blueLight,
  },
  notePrimaryText: {
    color: colors.blue,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
  },
  empty: {
    textAlign: 'center',
    color: colors.t3,
    marginTop: hp(40),
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font12,
  },
});
