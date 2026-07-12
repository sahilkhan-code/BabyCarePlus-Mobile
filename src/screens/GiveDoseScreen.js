import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
import { AuthContext } from '../context/AuthContext';
import useTodayDoses from '../hooks/useTodayDoses';
import SwipeToGive from '../components/medicine/SwipeToGive';
import CustomHeader from '../components/Common/CustomHeader';
import medicineApi from '../api/medicineApi';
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
  const { medicines, refetch } = useTodayDoses(childId || activeChild?.id);
  const [noteOpen, setNoteOpen] = useState(false);
  const [quickNote, setQuickNote] = useState('');
  const [photoModalVisible, setPhotoModalVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const indexReadyRef = useRef(false);
  const activeMedicineIdRef = useRef('');

  const medicineQueue = useMemo(() => {
    return (Array.isArray(medicines) ? medicines : [])
      .map((med) => {
        const sorted = [...(med.doses || [])].sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
        const pendingDose = sorted.find((d) => d.status === 'UPCOMING' || d.status === 'MISSED') || null;
        const fallbackDose = sorted[0] || null;
        return {
          medicine: med,
          targetDose: pendingDose,
          fallbackDose,
        };
      })
      .filter((item) => item.fallbackDose);
  }, [medicines]);

  const initialIndex = useMemo(() => {
    if (!medicineQueue.length) return 0;

    if (routeMedicineId) {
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

  const activeEntry = medicineQueue[activeIndex] || null;
  const activeMedicine = activeEntry?.medicine || null;
  const target = activeEntry?.targetDose || activeEntry?.fallbackDose || null;
  const actionable = target && (target.status === 'UPCOMING' || target.status === 'MISSED');
  const prevMedicineName = activeIndex > 0 ? medicineQueue[activeIndex - 1]?.medicine?.name : '';
  const nextMedicineName = activeIndex < medicineQueue.length - 1 ? medicineQueue[activeIndex + 1]?.medicine?.name : '';

  useEffect(() => {
    if (activeMedicine?.id) {
      activeMedicineIdRef.current = String(activeMedicine.id);
    }
  }, [activeMedicine?.id]);

  useEffect(() => {
    if (!medicineQueue.length) {
      setActiveIndex(0);
      indexReadyRef.current = false;
      activeMedicineIdRef.current = '';
      return;
    }

    if (!indexReadyRef.current) {
      setActiveIndex(initialIndex);
      indexReadyRef.current = true;
      return;
    }

    if (activeMedicineIdRef.current) {
      const pinnedIndex = medicineQueue.findIndex(
        (item) => String(item?.medicine?.id) === activeMedicineIdRef.current
      );
      if (pinnedIndex >= 0 && pinnedIndex !== activeIndex) {
        setActiveIndex(pinnedIndex);
        return;
      }
    }

    if (activeIndex > medicineQueue.length - 1) {
      setActiveIndex(medicineQueue.length - 1);
    }
  }, [medicineQueue, initialIndex, activeIndex]);

  const timelineRows = useMemo(() => {
    const rows = (activeMedicine?.doses || []).map((d) => ({
      ...d,
      medicineId: activeMedicine?.id,
      medicineName: activeMedicine?.name,
    }));
    return rows.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  }, [activeMedicine]);
  const visibleTimelineRows = useMemo(() => timelineRows.slice(0, 60), [timelineRows]);

  const lastGiven = useMemo(() => {
    const taken = timelineRows.filter((x) => x.status === 'TAKEN' && x.givenAt);
    if (!taken.length) return null;
    taken.sort((a, b) => new Date(b.givenAt) - new Date(a.givenAt));
    return taken[0].givenAt;
  }, [timelineRows]);

  const moveMedicine = useCallback((dir) => {
    if (!medicineQueue.length) return;
    setActiveIndex((curr) => {
      const next = curr + dir;
      if (next < 0 || next >= medicineQueue.length) return curr;
      const nextMedicineId = medicineQueue[next]?.medicine?.id;
      if (nextMedicineId) {
        activeMedicineIdRef.current = String(nextMedicineId);
      }
      return next;
    });
  }, [medicineQueue]);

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

  const onSwipeComplete = async () => {
    if (!actionable || !target?.id) return;
    await medicineApi.updateDose(target.id, {
      status: 'TAKEN',
      givenAt: new Date().toISOString(),
      givenBy: user?.name || 'Caregiver',
      notes: quickNote || undefined,
    });
    await refetch();
  };

  const doAction = async (action) => {
    if (!target?.id) return;
    if (action === 'skip') {
      await medicineApi.updateDose(target.id, { status: 'SKIPPED', notes: quickNote || undefined });
      await refetch();
      return;
    }
    if (action === 'missed') {
      await medicineApi.updateDose(target.id, { status: 'MISSED', notes: quickNote || undefined });
      await refetch();
      return;
    }
    setNoteOpen((v) => !v);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <CustomHeader navigation={navigation} title="Give Dose" rightIcon={false} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View {...cardPanResponder.panHandlers}>
          <LinearGradient colors={['#18243E', '#2D3E6B']} style={styles.hero}>
            {target ? (
              <>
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
                <View style={styles.heroTop}>
                  <View style={styles.heroIcon}>
                    <Text style={styles.heroEmoji}>{getMedEmoji(activeMedicine?.colorIndex || 0)}</Text>
                  </View>
                  <View style={styles.heroText}>
                    <Text style={styles.heroName}>{activeMedicine?.name || 'Medicine'}</Text>
                    <Text style={styles.heroMeta}>
                      {activeMedicine?.reason || 'Dose'}
                      {activeMedicine?.dosageAmount && activeMedicine?.dosageUnit ? ` · ${activeMedicine.dosageAmount} ${activeMedicine.dosageUnit}` : ''}
                      {' - due '}
                      {moment(target?.scheduledAt).format('h:mm A')}
                    </Text>
                    <Text style={styles.heroMetaAlt}>
                      {activeIndex + 1} of {medicineQueue.length} medicines today · swipe left/right to switch
                    </Text>
                  </View>
                </View>
                <SwipeToGive
                  key={target?.id || String(activeMedicine?.id || 'none')}
                  onComplete={onSwipeComplete}
                  disabled={!actionable}
                />
                {!actionable ? <Text style={styles.swipeDisabledText}>No pending dose for this medicine right now.</Text> : null}
              </>
            ) : (
              <Text style={styles.heroName}>No doses available right now</Text>
            )}
          </LinearGradient>
        </View>

        <Text style={styles.sectionLabel}>Who's giving it?</Text>
        <View style={styles.caregiverCard}>
          <View style={styles.caregiverLeft}>
            <View style={styles.caregiverAvatarWrap}>
              <Icon name="account-circle" size={wp(50)} color="#42A5F5" />
            </View>
            <View>
              <Text style={styles.caregiverName}>{user?.name || 'Caregiver'}</Text>
              {lastGiven ? (
                <Text style={styles.caregiverHint}>Given at {moment(lastGiven).format('h:mm A')}</Text>
              ) : null}
            </View>
          </View>
          <Text style={styles.caregiverTag}>You</Text>
        </View>

        <Text style={styles.sectionLabel}>Quick Actions</Text>
        <View style={styles.actionRow}>
          {QUICK_ACTIONS.map((qa) => (
            <QuickAction
              key={qa.key}
              title={qa.title}
              sub={qa.sub}
              icon={qa.icon}
              bg={qa.bg}
              iconColor={qa.iconColor}
              onPress={() => doAction(qa.key)}
            />
          ))}
        </View>

        {noteOpen ? (
          <View>
            <TextInput style={styles.noteInput} value={quickNote} onChangeText={setQuickNote} placeholder="Add quick note..." placeholderTextColor={colors.t3} />
            <TouchableOpacity
              style={styles.noteSaveBtn}
              onPress={async () => {
                if (!target?.id) return;
                await medicineApi.updateDose(target.id, { status: target.status, notes: quickNote || null });
                await refetch();
              }}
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
                  <Text style={[styles.statusText, { color: statusColor[row.status] || colors.t3 }]}>{row.status}</Text>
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
