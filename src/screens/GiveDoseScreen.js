import React, { useCallback, useContext, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
} from 'react-native';
import FullScreenImageModal from '../components/Common/FullScreenImageModal';
import { SafeAreaView } from 'react-native-safe-area-context';
import moment from 'moment';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import resolveMediaUri from '../utils/resolveMediaUri';
import { showAlert } from '../context/AlertContext';
import { AuthContext } from '../context/AuthContext';
import { canEditChildData } from '../utils/childPermissions';
import { buildDoseQueue, getStatusLabel } from '../utils/medicineTimeUtils';
import { confirmEarlyDose } from '../utils/confirmEarlyDose';
import useTodayDoses from '../hooks/useTodayDoses';
import SwipeToGive from '../components/medicine/SwipeToGive';
import CustomHeader from '../components/Common/CustomHeader';
import medicineApi from '../api/medicineApi';
import { cancelDoseAlerts } from '../services/medicineNotificationService';
import { colors, getMedEmoji, radius, shadow } from '../constants/medicineColors';
import fonts from '../theme/fonts';
import { hp, wp } from '../components/Common/HeightWidthRation';

const statusColor = {
  TAKEN: colors.mint,
  MISSED: colors.red,
  UPCOMING: colors.blue,
  SKIPPED: colors.orange,
};

const QUICK_ACTIONS = [
  { key: 'skip', title: 'Skip Dose', sub: 'Mark as skipped', icon: 'close-circle-outline', bg: '#FFF3E0', iconColor: '#FF9800' },
  { key: 'missed', title: 'Mark Missed', sub: 'Dose was missed', icon: 'clock-remove-outline', bg: '#FFEBEE', iconColor: '#F44336' },
  { key: 'note', title: 'Add Note', sub: 'Attach a note', icon: 'note-text-outline', bg: '#E3F2FD', iconColor: '#2196F3' },
];

function QuickAction({ title, sub, icon, bg, iconColor, onPress }) {
  return (
    <TouchableOpacity style={styles.action} onPress={onPress}>
      <View style={[styles.actionIconWrap, { backgroundColor: bg }]}>
        <Icon name={icon} size={wp(30)} color={iconColor} />
      </View>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionSub}>{sub}</Text>
    </TouchableOpacity>
  );
}

export default function GiveDoseScreen({ navigation, route }) {
  const { user, activeChild } = useContext(AuthContext);
  const { doseId, childId, medicineId: routeMedicineId } = route.params || {};
  const matchesChild = !!activeChild?.id && (!childId || String(childId) === String(activeChild.id));
  const canEdit = matchesChild && canEditChildData(activeChild);
  const { medicines, refetch } = useTodayDoses(matchesChild ? activeChild.id : null);
  const [draft, setDraft] = useState(null);
  const saving = useRef(false);
  const [photoModalVisible, setPhotoModalVisible] = useState(false);
  const [selectedMedicineId, setSelectedMedicineId] = useState(null);

  const medicineQueue = useMemo(() => buildDoseQueue(medicines, doseId), [medicines, doseId]);

  const initialIndex = useMemo(() => {
    if (!medicineQueue.length) return 0;

    if (routeMedicineId && !doseId) {
      const idx = medicineQueue.findIndex((item) => String(item.medicine.id) === String(routeMedicineId));
      if (idx >= 0) return idx;
    }

    if (doseId) {
      const idx = medicineQueue.findIndex((item) =>
        (item.medicine.doses || []).some((d) => String(d.id) === String(doseId))
      );
      if (idx >= 0) return idx;
    }

    const firstPending = medicineQueue.findIndex((item) => item.targetDose);
    return firstPending >= 0 ? firstPending : 0;
  }, [medicineQueue, routeMedicineId, doseId]);

  const selectedIndex = medicineQueue.findIndex(item => item.medicine.id === selectedMedicineId);
  const activeIndex = selectedIndex >= 0 ? selectedIndex : initialIndex;
  const activeEntry = medicineQueue[activeIndex] || null;
  const activeMedicine = activeEntry?.medicine || null;
  const target = activeEntry?.targetDose || activeEntry?.fallbackDose || null;
  const noteOpen = !!draft && draft.id === target?.id;
  const actionable = target && (target.status === 'UPCOMING' || target.status === 'MISSED');
  const prevMedicineName = activeIndex > 0 ? medicineQueue[activeIndex - 1]?.medicine?.name : '';
  const nextMedicineName = activeIndex < medicineQueue.length - 1 ? medicineQueue[activeIndex + 1]?.medicine?.name : '';

  const timelineRows = useMemo(() => {
    const rows = (activeMedicine?.doses || []).map((d) => ({
      ...d,
      medicineId: activeMedicine?.id,
      medicineName: activeMedicine?.name,
    }));
    return rows.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  }, [activeMedicine]);
  const visibleTimelineRows = useMemo(() => timelineRows.slice(0, 60), [timelineRows]);

  const taken = target?.status === 'TAKEN';
  const canSwitch = medicineQueue.length > 1;

  const moveMedicine = useCallback((dir) => {
    const next = medicineQueue[activeIndex + dir];
    if (next) setSelectedMedicineId(next.medicine.id);
  }, [activeIndex, medicineQueue]);

  const cardPanResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > Math.abs(gesture.dy) && Math.abs(gesture.dx) > 14,
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx <= -40) {
            moveMedicine(1);
            return;
          }
          if (gesture.dx >= 40) {
            moveMedicine(-1);
          }
        },
      }),
    [moveMedicine]
  );

  const saveDose = async (status) => {
    if (!canEdit || saving.current || !target?.id || (status && !actionable)) return false;
    saving.current = true;
    try {
      if (!await confirmEarlyDose(target, status, activeMedicine?.name, activeChild?.name)) return false;
      const payload = status ? {
        status, expectedStatus: target.status, expectedScheduledAt: target.scheduledAt,
      } : {};
      if (status === 'TAKEN') {
        payload.givenAt = new Date().toISOString();
      }
      if (noteOpen) payload.notes = draft.text.trim() || null;
      const res = await medicineApi.updateDose(target.id, payload);
      if (!res.success) {
        showAlert({ title: 'Dose update failed', message: res.error || 'Check the record and try again.' });
        if (res.status === 409) await refetch();
        return false;
      }
      if (status === 'TAKEN' || status === 'SKIPPED') {
        await cancelDoseAlerts(target.id).catch(() => {
          showAlert({ title: 'Dose updated', message: 'The previous alarm may still be active on this phone.' });
        });
      }
      if (noteOpen) setDraft(null);
      await refetch();
      return true;
    } catch {
      showAlert({ title: 'Unable to confirm dose', message: 'Check the dose history before retrying.' });
      return false;
    } finally {
      saving.current = false;
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <CustomHeader navigation={navigation} title="Give Dose" rightIcon={false} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View {...cardPanResponder.panHandlers}>
          <LinearGradient colors={['#18243E', '#2D3E6B']} style={styles.hero}>
            {target ? (
              <>
                {canSwitch ? (
                  <View style={styles.switchRow}>
                    <TouchableOpacity
                      disabled={activeIndex <= 0}
                      style={[styles.switchBtn, activeIndex <= 0 && styles.switchBtnDisabled]}
                      onPress={() => moveMedicine(-1)}
                    >
                      <Icon name="chevron-left" size={wp(16)} color={colors.white} />
                    </TouchableOpacity>
                    <Text style={styles.switchLabel} numberOfLines={1}>
                      {prevMedicineName ? `◀ ${prevMedicineName}` : 'Start'}
                      {'  •  '}
                      {nextMedicineName ? `${nextMedicineName} ▶` : 'End'}
                    </Text>
                    <TouchableOpacity
                      disabled={activeIndex >= medicineQueue.length - 1}
                      style={[styles.switchBtn, activeIndex >= medicineQueue.length - 1 && styles.switchBtnDisabled]}
                      onPress={() => moveMedicine(1)}
                    >
                      <Icon name="chevron-right" size={wp(16)} color={colors.white} />
                    </TouchableOpacity>
                  </View>
                ) : null}
                <View style={styles.heroTop}>
                  <View style={styles.heroIcon}>
                    <Text style={styles.heroEmoji}>{getMedEmoji(activeMedicine?.colorIndex || 0)}</Text>
                  </View>
                  <View style={styles.heroText}>
                    <Text style={styles.heroMeta}>{activeChild?.name}</Text>
                    <Text style={styles.heroName}>{activeMedicine?.name || 'Medicine'}</Text>
                    <Text style={styles.heroMeta}>
                      {activeMedicine?.reason || 'Dose'}
                      {activeMedicine?.dosageAmount && activeMedicine?.dosageUnit ? ` · ${activeMedicine.dosageAmount} ${activeMedicine.dosageUnit}` : ''}
                      {' - due '}
                      {moment(target?.scheduledAt).format('h:mm A')}
                    </Text>
                    {canSwitch ? (
                      <Text style={styles.heroMetaAlt}>
                        {activeIndex + 1} of {medicineQueue.length} medicines today · swipe left/right to switch
                      </Text>
                    ) : null}
                  </View>
                </View>
                {canEdit ? <SwipeToGive
                  key={target?.id || String(activeMedicine?.id || 'none')}
                  onComplete={() => saveDose('TAKEN')}
                  disabled={!actionable}
                /> : <Text style={styles.swipeDisabledText}>Read-only access</Text>}
                {!actionable ? <Text style={styles.swipeDisabledText}>{taken ? 'This dose has already been logged.' : 'This dose was skipped.'}</Text> : null}
              </>
            ) : (
              <Text style={styles.heroName}>No doses available right now</Text>
            )}
          </LinearGradient>
        </View>

        {(taken || (canEdit && actionable)) ? (
          <>
            <Text style={styles.sectionLabel}>{taken ? 'Recorded by' : "Who's giving it?"}</Text>
            <View style={styles.caregiverCard}>
              <View style={styles.caregiverLeft}>
                <View style={styles.caregiverAvatarWrap}>
                  <Icon name="account-circle" size={wp(50)} color="#42A5F5" />
                </View>
                <View>
                  <Text style={styles.caregiverName}>{taken ? (target.givenBy || 'Unknown') : (user?.name || 'Caregiver')}</Text>
                  {taken && target.givenAt ? (
                    <Text style={styles.caregiverHint}>Given at {moment(target.givenAt).format('h:mm A')}</Text>
                  ) : null}
                </View>
              </View>
              {!taken ? <Text style={styles.caregiverTag}>You</Text> : null}
            </View>
          </>
        ) : null}
        <Text style={styles.sectionLabel}>Quick Actions</Text>
        <View style={styles.actionRow}>
          {QUICK_ACTIONS.filter(qa => canEdit && (actionable || (target && qa.key === 'note'))).map((qa) => (
            <QuickAction
              key={qa.key}
              title={qa.title}
              sub={qa.sub}
              icon={qa.icon}
              bg={qa.bg}
              iconColor={qa.iconColor}
              onPress={() => qa.key === 'note'
                ? setDraft(noteOpen ? null : { id: target.id, text: target.notes || '' })
                : saveDose(qa.key === 'skip' ? 'SKIPPED' : 'MISSED')}
            />
          ))}
        </View>

        {canEdit && noteOpen ? (
          <View>
            <TextInput style={styles.noteInput} value={draft.text} onChangeText={text => setDraft({ id: target.id, text })} placeholder="Add quick note..." placeholderTextColor={colors.t3} />
            <TouchableOpacity
              style={styles.noteSaveBtn}
              onPress={() => saveDose()}
            >
              <Text style={styles.noteSaveText}>Save Note</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {activeMedicine && (activeMedicine.doctorName || activeMedicine.notes || activeMedicine.photoUrl) ? (
          <View style={styles.detailsCard}>
            <Text style={[styles.sectionLabel, styles.sectionLabelInline, { marginBottom: hp(6) }]}>
              Instructions & Prescription
            </Text>
            <View style={styles.detailsBody}>
              {activeMedicine.doctorName ? (
                <View style={styles.detailItem}>
                  <Icon name="doctor" size={wp(14)} color={colors.t2} />
                  <Text style={styles.detailText}>Doctor: {activeMedicine.doctorName}</Text>
                </View>
              ) : null}
              {activeMedicine.notes ? (
                <View style={styles.detailItem}>
                  <Icon name="information-outline" size={wp(14)} color={colors.t2} />
                  <Text style={styles.detailText}>Instructions: {activeMedicine.notes}</Text>
                </View>
              ) : null}
              {activeMedicine.photoUrl ? (
                <View style={styles.photoContainer}>
                  <Text style={styles.detailLabel}>Prescription Photo:</Text>
                  <TouchableOpacity onPress={() => setPhotoModalVisible(true)} activeOpacity={0.8}>
                    <Image source={{ uri: resolveMediaUri(activeMedicine.photoUrl) }} style={styles.detailsPhoto} resizeMode="contain" />
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}

        <View style={styles.timelineHeader}>
          <Text style={[styles.sectionLabel, styles.sectionLabelInline]}>
            Timeline {activeMedicine?.name ? `- ${activeMedicine.name}` : ''}
          </Text>
          <TouchableOpacity
            style={styles.timelineBtn}
            onPress={() => navigation.navigate('MedicineHistory', { medicineId: activeMedicine?.id || null })}
          >
            <Text style={styles.timelineBtnText}>View Full Timeline</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.timeline}>
          {visibleTimelineRows.map((row) => (
            <View key={row.id} style={styles.timelineRowContainer}>
              <View style={styles.lineRow}>
                <Text style={styles.lineTime}>{moment(row.scheduledAt).format('h:mm A')}</Text>
                <View style={[styles.dot, { backgroundColor: statusColor[row.status] || colors.t3 }]} />
                <Text style={styles.lineName} numberOfLines={1}>{row.medicineName}</Text>
                <View style={[styles.statusPill, { backgroundColor: `${statusColor[row.status] || colors.t3}22` }]}>
                  <Text style={[styles.statusText, { color: statusColor[row.status] || colors.t3 }]}>{getStatusLabel(row.status).toUpperCase()}</Text>
                </View>
              </View>
              {row.status === 'TAKEN' && (row.givenBy || row.notes) ? (
                <View style={styles.rowMetadata}>
                  {row.givenBy ? (
                    <Text style={styles.rowMetaText}>Given by: {row.givenBy}</Text>
                  ) : null}
                  {row.notes ? (
                    <Text style={styles.rowNotesText}>Note: {row.notes}</Text>
                  ) : null}
                </View>
              ) : null}
            </View>
          ))}
          {!visibleTimelineRows.length ? (
            <Text style={styles.emptyTimeline}>No timeline events for this medicine yet.</Text>
          ) : null}
          {timelineRows.length > visibleTimelineRows.length ? (
            <Text style={styles.timelineCapText}>Showing latest {visibleTimelineRows.length} events</Text>
          ) : null}
        </View>
        <FullScreenImageModal
          visible={photoModalVisible}
          onClose={() => setPhotoModalVisible(false)}
          imageUri={activeMedicine?.photoUrl ? resolveMediaUri(activeMedicine.photoUrl) : null}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    paddingHorizontal: wp(14),
    paddingVertical: hp(14),
    paddingBottom: hp(30),
  },
  hero: {
    borderRadius: radius.xl,
    paddingHorizontal: wp(14),
    paddingVertical: hp(14),
    ...shadow.lift,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(8),
  },
  switchBtn: {
    width: wp(26),
    height: wp(26),
    borderRadius: wp(13),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  switchBtnDisabled: {
    opacity: 0.4,
  },
  switchLabel: {
    flex: 1,
    textAlign: 'center',
    color: '#9EB1E7',
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font10,
    marginHorizontal: wp(8),
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroIcon: {
    width: wp(38),
    height: wp(38),
    borderRadius: wp(19),
    backgroundColor: '#364C82',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: wp(10),
  },
  heroEmoji: {
    fontSize: fonts.size.font16,
  },
  heroText: {
    flex: 1,
  },
  heroName: {
    color: colors.white,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font18,
  },
  heroMeta: {
    marginTop: hp(2),
    color: '#CAD7FF',
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font11,
  },
  heroMetaAlt: {
    marginTop: hp(2),
    color: '#9EB1E7',
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font10,
  },
  swipeDisabledText: {
    marginTop: hp(8),
    color: '#B7C8F2',
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font10,
  },
  sectionLabel: {
    marginTop: hp(14),
    marginBottom: hp(8),
    color: colors.t3,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  sectionLabelInline: {
    marginTop: 0,
    marginBottom: 0,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: hp(14),
    marginBottom: hp(8),
  },
  timelineBtn: {
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: wp(10),
    paddingVertical: hp(6),
    backgroundColor: colors.white,
  },
  timelineBtnText: {
    color: colors.blue,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
  },
  caregiverCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: wp(12),
    paddingVertical: hp(10),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadow.card,
  },
  caregiverLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  caregiverAvatarWrap: {
    width: wp(50),
    height: wp(50),
    borderRadius: wp(50),
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: wp(10),
  },
  caregiverAvatar: {
    marginRight: wp(38),
  },
  caregiverName: {
    color: colors.t1,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
  },
  caregiverHint: {
    color: colors.t3,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font10,
  },
  caregiverTag: {
    color: colors.mintDark,
    backgroundColor: colors.mintLight,
    borderRadius: radius.sm,
    paddingHorizontal: wp(10),
    paddingVertical: hp(5),
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  action: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: wp(6),
    paddingVertical: hp(10),
    marginHorizontal: wp(3),
    ...shadow.card,
  },
  actionIconWrap: {
    width: wp(44),
    height: wp(44),
    borderRadius: wp(22),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(6),
  },
  actionTitle: {
    color: colors.t1,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
  },
  actionSub: {
    marginTop: hp(2),
    color: colors.t3,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font10,
  },
  noteInput: {
    marginTop: hp(4),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: wp(12),
    paddingVertical: hp(10),
    color: colors.t1,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font12,
  },
  noteSaveBtn: {
    marginTop: hp(6),
    alignSelf: 'flex-end',
    borderRadius: radius.sm,
    backgroundColor: colors.blueLight,
    paddingHorizontal: wp(12),
    paddingVertical: hp(6),
  },
  noteSaveText: {
    color: colors.blue,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
  },
  timeline: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: wp(10),
    paddingVertical: hp(8),
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: hp(7),
  },
  lineTime: {
    width: wp(62),
    color: colors.t3,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font10,
  },
  dot: {
    width: wp(8),
    height: wp(8),
    borderRadius: wp(4),
    marginHorizontal: wp(8),
  },
  lineName: {
    flex: 1,
    color: colors.t1,
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font12,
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
  emptyTimeline: {
    textAlign: 'center',
    color: colors.t3,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font11,
    paddingVertical: hp(8),
  },
  timelineCapText: {
    textAlign: 'center',
    color: colors.t3,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font10,
    paddingTop: hp(6),
  },
  detailsCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: wp(12),
    paddingVertical: hp(12),
    marginTop: hp(14),
    ...shadow.card,
  },
  detailsBody: {
    marginTop: hp(4),
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(6),
  },
  detailText: {
    color: colors.t2,
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font12,
    marginLeft: wp(6),
    flex: 1,
  },
  photoContainer: {
    marginTop: hp(8),
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: hp(8),
  },
  detailLabel: {
    color: colors.t3,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
    textTransform: 'uppercase',
    marginBottom: hp(6),
  },
  detailsPhoto: {
    width: '100%',
    height: hp(140),
    borderRadius: radius.md,
    backgroundColor: '#f5f5f5',
    marginTop: hp(4),
  },
  timelineRowContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
    paddingVertical: hp(4),
  },
  rowMetadata: {
    paddingLeft: wp(78),
    paddingBottom: hp(4),
  },
  rowMetaText: {
    color: colors.t3,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font10,
  },
  rowNotesText: {
    color: colors.t2,
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font10,
    marginTop: hp(2),
  },
});
