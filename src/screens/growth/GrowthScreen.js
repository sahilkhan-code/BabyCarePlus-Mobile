import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  RefreshControl,
} from 'react-native';


import { AuthContext } from '../../context/AuthContext';
import API from '../../api';
import AppInput from '../../components/Common/AppInput';
import { hp, wp } from '../../components/Common/HeightWidthRation';
import moment from 'moment';
import { CustomActions } from '../../components/Common/customActions';
import GrowthChart from '../../components/Growth/GrowthChart';
import { showAlert } from '../../context/AlertContext';

import calculateAgeText from '../../utils/calculateAge';
import { calculateAgeInMonths } from '../../utils/calculateAgeInMonths';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import sanitizeDecimalInput from '../../utils/sanitizeDecimalInput';
import UnitPicker from '../../components/Growth/UnitPicker';

import {
  getWeightStatus,
  getHeightStatus,
  getHeadStatus,
} from '../../utils/whoGrowthStatus';
import fonts from '../../theme/fonts';
import AppDatePicker from '../../components/Common/AppDatePicker';
import DraggableFab from '../../components/DraggableFab';
import GrowthSkeleton from '../../components/Common/GrowthSkeleton';
import { getGrowthInsight, getOverallSummary } from '../../utils/growthInsights';
import { useAppTheme, useThemedStyles } from '../../context/AppThemeContext';
import eventBus from '../../utils/eventBus';
import { canEditChildData } from '../../utils/childPermissions';



const METRICS = [
  { key: 'weight', label: 'Weight', unit: 'kg', color: '#2563EB' },
  { key: 'height', label: 'Height', unit: 'cm', color: '#16A34A' },
  { key: 'headCircumference', label: 'Head', unit: 'cm', color: '#9333EA' },
  { key: 'armCircumference', label: 'Arm', unit: 'cm', color: '#F97316' },
];

export default function GrowthScreen() {
  const { activeChild } = useContext(AuthContext);
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);

  const [chartType, setChartType] = useState('line');
  const [activeMetric, setActiveMetric] = useState(METRICS[0]);

  const [modalVisible, setModalVisible] = useState(false);
  const [actionsVisible, setActionsVisible] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [headCircumference, setHeadCircumference] = useState('');
  const [armCircumference, setArmCircumference] = useState('');

  const [expandedRecordId, setExpandedRecordId] = useState(null);

  const [inputHeightUnit, setInputHeightUnit] = useState('cm');
  const [inputWeightUnit, setInputWeightUnit] = useState('kg');

  const [selectedDate, setSelectedDate] = useState(null);

  const [useAltUnits, setUseAltUnits] = useState(false);
  const heightUnitLabel = useAltUnits ? 'm' : 'cm';
  const weightUnitLabel = useAltUnits ? 'lb' : 'kg';

  const ageText = calculateAgeText(activeChild?.dateOfBirth);
  const canEditCurrentChild = canEditChildData(activeChild);

  const fetchGrowth = useCallback(async () => {
    if (!activeChild) return;
    setLoading(true);
    try {
      const res = await API.growth.get(activeChild.id);
      if (res.success) setRecords(res.data || []);
      else showAlert({ title: 'Could not load growth', message: res.error || 'Please retry.' });
    } finally {
      setLoading(false);
    }
  }, [activeChild]);

  useEffect(() => {
    fetchGrowth();
  }, [fetchGrowth]);

  useEffect(() => {
    const onChildSync = (payload) => {
      const eventChildId = Number(payload?.childId);
      if (!activeChild?.id || eventChildId !== Number(activeChild.id)) return;
      fetchGrowth();
    };

    eventBus.on('CHILD_SYNC', onChildSync);
    return () => eventBus.off('CHILD_SYNC', onChildSync);
  }, [activeChild?.id, fetchGrowth]);

  const sortedRecords = useMemo(() => {
    return [...records].sort((a, b) => {
      const dateDiff =
        new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime();

      if (dateDiff !== 0) return dateDiff;

      // 🔹 fallback: newest created first
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [records]);


  const toCm = (v, u) => (u === 'm' ? v * 100 : v);
  const toKg = (v, u) => (u === 'lb' ? v * 0.453592 : v);

  const displayHeight = v => (useAltUnits ? (v / 100).toFixed(2) : v);
  const displayWeight = v =>
    useAltUnits ? (v / 0.453592).toFixed(2) : v;

  const closeForm = () => {
    setHeight('');
    setWeight('');
    setHeadCircumference('');
    setArmCircumference('');
    setInputHeightUnit('cm');
    setInputWeightUnit('kg');
    setSelectedRecord(null);
    setModalVisible(false);
    setSelectedDate(null);
  };

  const onSave = async () => {
    if (!height || !weight) {
      showAlert({
        title: 'Missing data',
        message: 'Please enter both height and weight before saving.'
      });
      return;
    }
    const payload = {
      height: height ? toCm(Number(height), inputHeightUnit) : null,
      weight: weight ? toKg(Number(weight), inputWeightUnit) : null,
      headCircumference: headCircumference
        ? Number(headCircumference)
        : null,
      armCircumference: armCircumference ? Number(armCircumference) : null,
      recordedAt: selectedDate
        ? moment(selectedDate).format('YYYY-MM-DD')
        : moment().format('YYYY-MM-DD'),
    };

    if ([payload.height, payload.weight, payload.headCircumference, payload.armCircumference]
      .some(value => value !== null && (!Number.isFinite(value) || value <= 0))) {
      showAlert({ title: 'Invalid measurement', message: 'Use positive numbers for all entered measurements.' });
      return;
    }
    const res = selectedRecord
      ? await API.growth.update(selectedRecord.id, payload)
      : await API.growth.add({ childId: activeChild.id, ...payload });
    if (!res.success) {
      showAlert({ title: 'Could not save measurement', message: res.error });
      return;
    }

    closeForm();
    fetchGrowth();
  };

  const onDelete = async () => {
    const res = await API.growth.delete(selectedRecord.id);
    if (!res.success) {
      showAlert({ title: 'Could not delete measurement', message: res.error });
      return;
    }
    setActionsVisible(false);
    setSelectedRecord(null);
    fetchGrowth();
  };

  if (!activeChild) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No Data Available</Text>
      </View>
    );
  }

  if (loading && records.length === 0) {
    return <GrowthSkeleton />;
  }

  return (

    <View style={styles.container}>
      {canEditCurrentChild ? (
        <DraggableFab
          onPress={() => setModalVisible(true)}
          topInset={hp(90)}
          bottomInset={hp(95)}
        />
      ) : null}
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={fetchGrowth}
            colors={[colors.blueTheme]}
          />
        }
      >

        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Growth Records</Text>
            <Text style={styles.headerSub}>Age: {ageText}</Text>
          </View>
        </View>



        {/* CHART */}
        <GrowthChart
          records={[...sortedRecords].reverse()}
          chartType={chartType}
          setChartType={setChartType}
          activeMetric={activeMetric}
          setActiveMetric={setActiveMetric}
          heightUnit={heightUnitLabel}
          weightUnit={weightUnitLabel}
        />

        {/* ASSISTANT SUMMARY */}
        <View style={styles.assistantSummaryCard}>
          <View style={styles.assistantHeader}>
            <Icon name="robot-happy-outline" size={hp(24)} color={colors.blueTheme} />
            <Text style={styles.assistantTitle}>Growth Assistant</Text>
          </View>
          <Text style={styles.assistantText}>
            {getOverallSummary(sortedRecords)}
          </Text>
        </View>


        <TouchableOpacity
          onPress={() => setUseAltUnits(p => !p)}
          style={styles.unitToggle}
        >
          <Text style={styles.unitToggleText}>
            {useAltUnits ? 'Show cm / kg' : 'Show m / lb'}
          </Text>
        </TouchableOpacity>

        {sortedRecords.map(record => {
          const isExpanded = expandedRecordId === record.id;

          return (
            <TouchableOpacity
              key={record.id}
              onLongPress={
                canEditCurrentChild
                  ? () => {
                    setSelectedRecord(record);
                    setActionsVisible(true);
                  }
                  : undefined
              }
              style={styles.card}
            >
              <Text style={styles.cardDate}>
                {moment.utc(record.recordedAt).format('DD MMM YYYY')}
              </Text>

              <View style={styles.metricRow}>
                <Metric
                  label="Weight"
                  value={
                    record.weight != null
                      ? displayWeight(record.weight)
                      : null
                  }
                  unit={weightUnitLabel}
                  color="#2563EB"
                />
                <Metric
                  label="Height"
                  value={
                    record.height != null
                      ? displayHeight(record.height)
                      : null
                  }
                  unit={heightUnitLabel}
                  color="#16A34A"
                />
                <Metric
                  label="Head"
                  value={record.headCircumference}
                  unit="cm"
                  color="#9333EA"
                />
                <Metric
                  label="Arm"
                  value={record.armCircumference}
                  unit="cm"
                  color="#F97316"
                />
              </View>

              <TouchableOpacity
                onPress={() =>
                  setExpandedRecordId(isExpanded ? null : record.id)
                }
                style={styles.expandBtn}
              >
                <Text style={styles.expandText}>
                  {isExpanded ? 'Hide Insights' : 'View Insights'}
                </Text>
                <Icon
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.green}
                />
              </TouchableOpacity>

              {isExpanded && (
                <View style={styles.insightBox}>
                  {[
                    { label: 'Weight', value: record.weight, statusFunc: getWeightStatus },
                    { label: 'Height', value: record.height, statusFunc: getHeightStatus },
                    { label: 'Head', value: record.headCircumference, statusFunc: getHeadStatus },
                  ].map((m, idx) => {
                    if (m.value == null) return null;
                    const status = m.statusFunc({
                      ageInMonths: calculateAgeInMonths(activeChild.dateOfBirth, record.recordedAt),
                      gender: activeChild.gender,
                      value: m.value,
                    });
                    const insight = getGrowthInsight(m.label, status);

                    return (
                      <View
                        key={idx}
                        style={[
                          styles.insightEntry,
                          {
                            backgroundColor: insight.color + '05',
                            borderColor: insight.color + '20'
                          }
                        ]}
                      >
                        <View style={styles.insightHeaderRow}>
                          <Text style={[styles.insightLabel, { color: insight.color }]}>{m.label}</Text>
                          <View style={[styles.statusBadge, { backgroundColor: insight.color + '15' }]}>
                            <Text style={[styles.statusText, { color: insight.color }]}>{insight.label}</Text>
                          </View>
                        </View>
                        <Text style={styles.insightMessage}>{insight.message}</Text>
                      </View>
                    );
                  })}
                </View>
              )}

            </TouchableOpacity>
          );
        })}

        {loading && records.length > 0 && <ActivityIndicator style={styles.loader} />}

        {/* MODAL */}
        <Modal visible={canEditCurrentChild && modalVisible} onRequestClose={closeForm} transparent animationType="fade">
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>
                {selectedRecord ? 'Edit Growth' : 'Add Growth'}
              </Text>

              <AppDatePicker
                label="Select Date"
                value={selectedDate}
                onChange={setSelectedDate}
                maxDate={new Date().toISOString().split('T')[0]}
              // mode="dob"
              />

              <View style={styles.inputRow}>
                <View style={styles.flex1}>
                  <AppInput
                    placeholder="Enter Height"
                    keyboardType="decimal-pad"
                    value={height}
                    onChangeText={t => setHeight(sanitizeDecimalInput(t))}
                    addStyleContainer={styles.inputStyle}
                    label={'Height'}
                  />
                </View>
                <UnitPicker
                  value={inputHeightUnit}
                  options={['cm', 'm']}
                  onChange={setInputHeightUnit}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={styles.flex1}>
                  <AppInput
                    placeholder="Enter Weight"
                    keyboardType="decimal-pad"
                    value={weight}
                    onChangeText={t => setWeight(sanitizeDecimalInput(t))}
                    addStyleContainer={styles.inputStyle}
                    label={'Weight'}
                  />
                </View>
                <UnitPicker
                  value={inputWeightUnit}
                  options={['kg', 'lb']}
                  onChange={setInputWeightUnit}
                />
              </View>

              <AppInput
                placeholder="Head Circumference (cm)"
                value={headCircumference}
                onChangeText={t =>
                  setHeadCircumference(sanitizeDecimalInput(t))
                }
                label={'Enter Head Circumference'}
                addStyleContainer={styles.inputStyle}
              />

              <AppInput
                placeholder="Arm Circumference (cm)"
                value={armCircumference}
                onChangeText={t =>
                  setArmCircumference(sanitizeDecimalInput(t))
                }
                label={'Enter Arm Circumference'}
                addStyleContainer={styles.inputStyle}
              />

              <View style={styles.modalFooter}>
                <TouchableOpacity style={styles.cancelBtn} onPress={closeForm}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={onSave}>
                  <Text style={styles.saveText}>Save Record</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <CustomActions
          visible={actionsVisible}
          title="Growth Actions"
          options={[
            {
              label: 'Edit',
              onPress: () => {
                setActionsVisible(false);
                setHeight(String(selectedRecord?.height ?? ''));
                setWeight(String(selectedRecord?.weight ?? ''));
                setHeadCircumference(
                  String(selectedRecord?.headCircumference ?? '')
                );
                setArmCircumference(
                  String(selectedRecord?.armCircumference ?? '')
                );
                setSelectedDate(
                  selectedRecord?.recordedAt
                    ? moment.utc(selectedRecord.recordedAt).format('YYYY-MM-DD')
                    : null
                );
                setModalVisible(true);
              },
            },
            {
              label: 'Delete',
              destructive: true,
              onPress: onDelete,
            },
          ]}
          onCancel={() => {
            setActionsVisible(false);
            setSelectedRecord(null);
          }}
        />
      </ScrollView>
    </View>
  );
}


function Metric({ label, value, unit, color }) {
  const styles = useThemedStyles(createStyles);
  const iconMap = {
    Weight: 'scale-bathroom',
    Height: 'human-male-height',
    Head: 'baby-face-outline',
    Arm: 'arm-flex-outline',
  };

  return (
    <View style={styles.metricItem}>
      <View style={[styles.metricIconBox, { backgroundColor: color + '15' }]}>
        <Icon name={iconMap[label] || 'chart-line'} size={hp(20)} color={color} />
      </View>
      <View style={styles.metricTextContent}>
        <Text style={styles.metricLabel}>{label}</Text>
        <Text style={[styles.metricValue, { color: color }]}>
          {value ?? '--'}<Text style={styles.metricUnit}> {unit}</Text>
        </Text>
      </View>
    </View>
  );
}

const createStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundF5F7,
  },
  screen: {
    padding: hp(14),
    backgroundColor: colors.backgroundF5F7,
  },
  scrollContent: {
    paddingBottom: hp(40),
  },

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font20,
    textAlign: 'center',
    color: colors.grey4A,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: fonts.size.font20,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
  },
  headerSub: {
    color: colors.black07,
    fontSize: fonts.size.font14,
  },

  unitToggle: {
    alignSelf: 'flex-end',
    marginBottom: hp(10),
    borderRadius: 20,
    backgroundColor: colors.blueTheme,
    height: hp(30),
    width: wp(100),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: hp(20),
  },
  unitToggleText: {
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.semiBold,
    color: colors.whiteFF,
    marginTop: hp(3),
  },

  card: {
    backgroundColor: colors.whiteFF,
    borderRadius: 20,
    padding: 16,
    marginTop: hp(12),
    elevation: 4,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    borderLeftWidth: 4,
    borderLeftColor: colors.blueTheme,
  },
  cardDate: {
    fontSize: fonts.size.font14,
    color: colors.grey4A,
    marginBottom: hp(12),
    fontFamily: fonts.type.bold,
  },

  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: hp(8),
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  metricIconBox: {
    width: hp(36),
    height: hp(36),
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(8),
  },
  metricTextContent: {
    justifyContent: 'center',
  },
  metricLabel: {
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.medium,
    color: colors.grey71,
    marginBottom: hp(1),
  },
  metricValue: {
    fontSize: fonts.size.font14,
    fontFamily: fonts.type.bold,
  },
  metricUnit: {
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.medium,
    color: colors.grey71,
  },

  metricStatus: {
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.semiBold,
    marginTop: hp(2),
  },

  expandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: hp(6),
  },
  expandText: {
    fontSize: fonts.size.font12,
    color: colors.green,
    marginRight: hp(2),
  },

  insightBox: {
    marginTop: hp(12),
    paddingTop: hp(10),
    borderTopWidth: 1,
    borderColor: colors.greyD1,
  },
  insightRow: {
    marginBottom: hp(8),
  },
  insightLabel: {
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.semiBold,
  },
  insightText: {
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.regular,
  },

  loader: {
    marginTop: hp(15),
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: hp(14),
  },
  modalCard: {
    backgroundColor: colors.whiteFF,
    borderRadius: 20,
    padding: hp(20),
  },
  modalTitle: {
    fontSize: fonts.size.font16,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
    marginBottom: hp(14),
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flex1: {
    flex: 1,
  },
  assistantSummaryCard: {
    backgroundColor: '#EEF2FF', // Very light indigo/blue
    // borderRadius: 10,
    padding: hp(16),
    marginTop: hp(16),
    borderWidth: 1,
    borderColor: '#E0E7FF',
    elevation: 4,
    shadowColor: colors.blueTheme,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  assistantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(8),
  },
  assistantTitle: {
    fontSize: fonts.size.font16,
    fontFamily: fonts.type.bold,
    color: colors.blueTheme,
    marginLeft: wp(8),
  },
  assistantText: {
    fontSize: fonts.size.font14,
    fontFamily: fonts.type.regular,
    color: colors.grey6A,
    lineHeight: hp(20),
  },
  insightEntry: {
    marginBottom: hp(12),
    padding: hp(12),
    borderRadius: 16,
    borderWidth: 1,
  },
  insightHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(6),
  },
  statusBadge: {
    paddingHorizontal: wp(10),
    paddingVertical: hp(3),
    borderRadius: 20,
  },
  statusText: {
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.bold,
    textTransform: 'uppercase',
  },
  insightMessage: {
    fontSize: fonts.size.font12,
    fontFamily: fonts.type.medium,
    color: colors.grey4A,
    lineHeight: hp(18),
  },
  modalFooter: {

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
  inputStyle: {
    height: hp(35),
    borderRadius: 10
  },
  metricIcon: {
    height: hp(20),
    width: hp(20),
    alignSelf: 'center',
    color: colors.green
  }
});
