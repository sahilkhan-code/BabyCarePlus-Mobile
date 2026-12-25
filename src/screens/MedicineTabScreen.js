import React, { useContext, useMemo, useState } from 'react';
import {
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AlarmAccessNotice from '../components/Common/AlarmAccessNotice';
import moment from 'moment';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import { showAlert } from '../context/AlertContext';
import medicineApi from '../api/medicineApi';
import { colors, radius } from '../constants/medicineColors';
import useTodayDoses from '../hooks/useTodayDoses';
import MedicineCard from '../components/medicine/MedicineCard';
import UrgentCarousel from '../components/medicine/UrgentCarousel';
import AddMedicineSheet from '../components/medicine/AddMedicineSheet';
import MedicineDetailSheet from '../components/medicine/MedicineDetailSheet';
import DraggableFab from '../components/DraggableFab';
import { CustomActions } from '../components/Common/customActions';
import fonts from '../theme/fonts';
import { hp, wp } from '../components/Common/HeightWidthRation';
import { canEditChildData } from '../utils/childPermissions';

function SegmentBar({ summary }) {
  const total = Math.max(1, Number(summary.total || 0));
  const takenPct = ((summary.taken || 0) / total) * 100;
  const missedPct = ((summary.missed || 0) / total) * 100;
  const upcomingPct = ((summary.upcoming || 0) / total) * 100;
  const skippedPct = ((summary.skipped || 0) / total) * 100;

  return (
    <View>
      <View style={styles.segmentTrack}>
        <View style={[styles.seg, { width: `${takenPct}%`, backgroundColor: colors.mint }]} />
        <View style={[styles.seg, { width: `${missedPct}%`, backgroundColor: colors.red }]} />
        <View style={[styles.seg, { width: `${skippedPct}%`, backgroundColor: colors.orange }]} />
        <View style={[styles.seg, { width: `${upcomingPct}%`, backgroundColor: colors.border }]} />
      </View>
      <View style={styles.legendRow}>
        <Text style={[styles.legendItem, { color: colors.mintDark }]}>{summary.taken || 0} Taken</Text>
        <Text style={[styles.legendItem, { color: colors.red }]}>{summary.missed || 0} Missed</Text>
        <Text style={[styles.legendItem, { color: colors.orange }]}>{summary.skipped || 0} Skipped</Text>
        <Text style={[styles.legendItem, { color: colors.t3 }]}>{summary.upcoming || 0} Upcoming</Text>
      </View>
    </View>
  );
}

export default function MedicineTabScreen({ navigation }) {
  const { activeChild } = useContext(AuthContext);
  const canEditCurrentChild = canEditChildData(activeChild);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [actionsVisible, setActionsVisible] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [detailMedicine, setDetailMedicine] = useState(null);
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);
  const { summary, medicines, missed, upcoming, refetch } = useTodayDoses(activeChild?.id);

  const nextAttentionDose = useMemo(() => missed[0] || upcoming[0] || null, [missed, upcoming]);

  useFocusEffect(
    React.useCallback(() => {
      refetch({ force: false });
    }, [refetch])
  );

  const openGive = (dose, medicine) => {
    if (!canEditCurrentChild) return;
    navigation.navigate('GiveDose', {
      doseId: dose?.id || null,
      childId: activeChild?.id,
      medicineId: medicine?.id || dose?.medicine?.id || null,
    });
  };

  const onPullRefresh = async () => {
    setRefreshing(true);
    await refetch({ force: true });
    setRefreshing(false);
  };

  const openActions = (medicine) => {
    if (!canEditCurrentChild) return;
    setSelectedMedicine(medicine);
    setActionsVisible(true);
  };

  const openEditMedicine = () => {
    if (!selectedMedicine) return;
    setActionsVisible(false);
    setEditingMedicine(selectedMedicine);
    setSheetOpen(true);
  };

  const handleEditFromDetails = (medicine) => {
    setEditingMedicine(medicine);
    setSheetOpen(true);
  };

  const handleDeleteFromDetails = (medicine) => {
    setSelectedMedicine(medicine);
    showAlert({
      title: 'Delete medicine?',
      message: `This will remove ${medicine.name} from active medicines.`,
      isConfirmation: true,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: async () => {
        const res = await medicineApi.deleteMedicine(medicine.id);
        if (!res?.success) {
          showAlert({ title: 'Delete failed', message: res?.error || 'Unable to delete medicine.' });
          return;
        }
        await refetch({ force: true });
      },
    });
  };

  const deleteMedicine = async () => {
    if (!selectedMedicine?.id) return;
    setActionsVisible(false);
    showAlert({
      title: 'Delete medicine?',
      message: `This will remove ${selectedMedicine.name} from active medicines.`,
      isConfirmation: true,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: async () => {
        const res = await medicineApi.deleteMedicine(selectedMedicine.id);
        if (!res?.success) {
          showAlert({ title: 'Delete failed', message: res?.error || 'Unable to delete medicine.' });
          return;
        }
        setSelectedMedicine(null);
        await refetch({ force: true });
      },
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={[colors.white, colors.blueLight]} style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.dateText}>{moment().format('dddd, MMM D')} • {activeChild?.name || 'Child'}</Text>
          <Text style={styles.title}>Medicine</Text>
        </View>
        <View style={styles.headerActions}>
          {canEditCurrentChild ? (
            <TouchableOpacity style={styles.logBtn} onPress={() => openGive(nextAttentionDose)}>
              <Text style={styles.logBtnText}>+ Log Dose</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={styles.moreBtn}
            onPress={() => navigation.navigate('MedicineHistory', { medicineId: null })}
          >
            <Icon name="timeline-text-outline" size={wp(14)} color={colors.t2} />
            <Text style={styles.moreText}>Timeline</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onPullRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        <AlarmAccessNotice channel="general" />
        <SegmentBar summary={summary} />

        <Text style={styles.sectionLabel}>Needs Attention</Text>
        <UrgentCarousel
          missed={missed}
          upcoming={upcoming}
          onDosePress={canEditCurrentChild ? openGive : undefined}
        />

        <Text style={styles.sectionLabel}>Active Medicines</Text>
        {medicines.map((item) => (
          <MedicineCard
            key={item.id}
            medicine={item}
            onGive={canEditCurrentChild ? openGive : undefined}
            onLongPress={canEditCurrentChild ? openActions : undefined}
            onPress={(med) => {
              setDetailMedicine(med);
              setDetailSheetOpen(true);
            }}
            onTimeline={() =>
              navigation.navigate('MedicineHistory', {
                medicineId: item.id,
                childId: activeChild?.id,
              })
            }
          />
        ))}

        {!medicines.length ? (
          <View style={styles.empty}>
            <Text style={styles.emptyT}>No active medicines yet</Text>
            <Text style={styles.emptyS}>Use + to add first medicine</Text>
          </View>
        ) : null}
      </ScrollView>

      {canEditCurrentChild ? (
        <DraggableFab
          onPress={() => {
            setEditingMedicine(null);
            setSheetOpen(true);
          }}
          topInset={hp(100)}
          bottomInset={hp(86)}
          backgroundColor={colors.bluetheme}
          textColor={colors.white}
        />
      ) : null}

      {canEditCurrentChild ? (
        <CustomActions
          visible={actionsVisible}
          title="Medicine Actions"
          options={[
            { label: 'Edit', onPress: openEditMedicine },
            { label: 'Delete', destructive: true, onPress: deleteMedicine },
          ]}
          onCancel={() => {
            setActionsVisible(false);
            setSelectedMedicine(null);
          }}
        />
      ) : null}
      <AddMedicineSheet
        visible={canEditCurrentChild && sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setEditingMedicine(null);
        }}
        childId={activeChild?.id}
        editingMedicine={editingMedicine}
        onSaved={async () => {
          setEditingMedicine(null);
          await refetch({ force: true });
        }}
      />
      <MedicineDetailSheet
        visible={detailSheetOpen}
        medicine={detailMedicine}
        onClose={() => {
          setDetailSheetOpen(false);
          setDetailMedicine(null);
        }}
        onEdit={handleEditFromDetails}
        onDelete={handleDeleteFromDetails}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: wp(16),
    paddingVertical: hp(10),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
    marginRight: wp(8),
  },
  dateText: {
    color: colors.t3,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font14,
  },
  title: {
    color: colors.t1,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font26,
    marginTop: hp(2),
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logBtn: {
    backgroundColor: colors.mint,
    borderRadius: radius.md,
    paddingHorizontal: wp(12),
    paddingVertical: hp(8),
    marginRight: wp(8),
  },
  logBtnText: {
    color: colors.white,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
  },
  moreBtn: {
    minWidth: wp(70),
    height: wp(34),
    borderRadius: wp(10),
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    paddingHorizontal: wp(10),
    flexDirection: 'row',
  },
  moreText: {
    color: colors.t2,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font11,
    marginLeft: wp(4),
  },
  content: {
    paddingHorizontal: wp(14),
    paddingTop: hp(10),
    paddingBottom: hp(120),
  },
  sectionLabel: {
    marginTop: hp(15),
    marginBottom: hp(10),
    color: colors.t3,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font14,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  segmentTrack: {
    flexDirection: 'row',
    height: hp(5),
    borderRadius: hp(6),
    overflow: 'hidden',
    backgroundColor: colors.border,
  },
  seg: {
    height: hp(5),
  },
  legendRow: {
    flexWrap: 'wrap',
    marginTop: hp(6),
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendItem: {
    marginRight: wp(14),
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font10,
  },
  empty: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: wp(14),
    paddingVertical: hp(14),
  },
  emptyT: {
    color: colors.t1,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font13,
  },
  emptyS: {
    marginTop: hp(4),
    color: colors.t3,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font11,
  },
});
