import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import moment from 'moment';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, getMedColor, getMedEmoji, radius, shadow } from '../../constants/medicineColors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../Common/HeightWidthRation';

const statusBg = {
  TAKEN: colors.mint,
  MISSED: 'rgba(255,96,96,0.55)',
  UPCOMING: '#E8EDF6',
  SKIPPED: '#D6DCE8',
};

function DoseDots({ doses }) {
  return (
    <View style={styles.dotRow}>
      {doses.map((d) => (
        <View key={d.id} style={[styles.dot, { backgroundColor: statusBg[d.status] || '#E8EDF6' }]} />
      ))}
    </View>
  );
}

export default function MedicineCard({ medicine, onGive, onTimeline, onLongPress, onPress }) {
  const medColor = getMedColor(medicine.colorIndex);
  const emoji = getMedEmoji(medicine.colorIndex);

  const metrics = useMemo(() => {
    const doseList = Array.isArray(medicine?.doses) ? medicine.doses : [];
    const taken = doseList.filter((d) => d.status === 'TAKEN').length;
    const resolved = doseList.filter((d) => d.status === 'TAKEN' || d.status === 'SKIPPED').length;
    const hasMissed = doseList.some((d) => d.status === 'MISSED');
    const nextDose = doseList.find((d) => d.status === 'UPCOMING');
    const allDone = doseList.length > 0 && resolved === doseList.length;
    const showGive = !!nextDose;
    return { taken, allDone, hasMissed, nextDose, showGive };
  }, [medicine]);

  const coursePct = useMemo(() => {
    const day = Math.max(1, Number(medicine.courseDay || 1));
    const total = Math.max(1, Number(medicine.courseDays || 1));
    return Math.min(100, Math.round((day / total) * 100));
  }, [medicine.courseDay, medicine.courseDays]);

  const doseList = Array.isArray(medicine?.doses) ? medicine.doses : [];
  const freq = Number(medicine?.frequency || 1);
  const dosageStr = medicine?.dosageAmount && medicine?.dosageUnit ? ` · ${medicine.dosageAmount} ${medicine.dosageUnit}` : '';
  const subtitle = `for ${medicine.reason || 'Care'}${dosageStr} · ${freq}x daily`;
  const leftStatusColor = metrics.hasMissed ? colors.red : metrics.allDone ? colors.mintDark : colors.blue;

  return (
    <TouchableOpacity
      activeOpacity={0.98}
      onPress={() => onPress && onPress(medicine)}
      onLongPress={() => onLongPress && onLongPress(medicine)}
    >
      <View style={[styles.card, metrics.hasMissed && styles.cardMissed]}>
        <View style={[styles.leftBar, { backgroundColor: leftStatusColor }]} />
        <View style={styles.body}>
          <View style={styles.topRow}>
            <View style={styles.titleRow}>
              <View style={[styles.iconWrap, { backgroundColor: metrics.hasMissed ? colors.redLight : `${medColor}22` }]}>
                <Text style={styles.iconText}>{emoji}</Text>
              </View>

              <View style={styles.titleStack}>
                <View style={styles.textCol}>
                  <Text style={styles.name} numberOfLines={1}>{medicine.name}</Text>
                  <Text style={styles.reason} numberOfLines={1}>{subtitle}</Text>
                </View>
                <Text style={styles.dayLabel}>Day {medicine.courseDay || 1}/{medicine.courseDays || 1}</Text>
              </View>
            </View>
          </View>

          <View style={styles.middleRow}>
            <View style={styles.doseRow}>
              <DoseDots doses={doseList} />
              <Text style={styles.doseText}>{metrics.taken} of {doseList.length} today</Text>
            </View>

            <View style={styles.rightCol}>
              {metrics.showGive && onGive ? (
                <TouchableOpacity
                  style={[styles.giveBtn, metrics.hasMissed && styles.giveBtnMissed]}
                  onPress={() => metrics.nextDose && onGive && onGive(metrics.nextDose, medicine)}
                >
                  <Text style={styles.giveBtnText}>Give -&gt;</Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.done}>
                  {metrics.hasMissed ? 'Missed' : metrics.allDone ? 'Done' : metrics.nextDose ? 'Upcoming' : 'No doses today'}
                </Text>
              )}
            </View>
          </View>

          <TouchableOpacity style={styles.timelineBtn} onPress={() => onTimeline && onTimeline(medicine)}>
            <Icon name="timeline-outline" size={wp(12)} color={colors.blue} />
            <Text style={styles.timelineText}>Full timeline</Text>
          </TouchableOpacity>

          <View style={styles.progressWrap}>
            <Text style={styles.progressTitle}>Course progress</Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${coursePct}%`, backgroundColor: medColor }]} />
            </View>
            <View style={styles.progressMetaRow}>
              <Text style={styles.progressMeta}>Day {medicine.courseDay || 1}</Text>
              <Text style={styles.progressMeta}>{medicine.courseDays || 1} {(medicine.courseDays || 1) === 1 ? 'day' : 'days'}</Text>
            </View>
          </View>

          {metrics.nextDose ? <Text style={styles.meta}>Next dose {moment(metrics.nextDose.scheduledAt).format('h:mm A')}</Text> : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: hp(10),
    overflow: 'hidden',
    ...shadow.card,
  },
  cardMissed: {
    borderColor: colors.red,
    borderWidth: 1.5,
  },
  leftBar: {
    width: wp(4),
  },
  body: {
    flex: 1,
    paddingHorizontal: wp(10),
    paddingVertical: hp(9),
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
  },
  titleStack: {
    justifyContent: 'space-between',
    flexDirection: 'row',
    flex: 1,
  },
  iconWrap: {
    width: wp(42),
    height: wp(42),
    borderRadius: wp(10),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: wp(8),
  },
  iconText: {
    fontSize: fonts.size.font18,
  },
  textCol: {
    flex: 1,
  },
  name: {
    fontSize: fonts.size.font16,
    color: colors.t1,
    fontFamily: fonts.type.bold,
  },
  reason: {
    fontSize: fonts.size.font12,
    color: colors.t3,
    fontFamily: fonts.type.regular,
  },
  middleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  rightCol: {
    alignItems: 'flex-end',
    marginLeft: wp(8),
  },
  dayLabel: {
    fontSize: fonts.size.font12,
    color: colors.t2,
    fontFamily: fonts.type.semiBold,
  },
  giveBtn: {
    marginTop: hp(6),
    backgroundColor: colors.mint,
    borderRadius: radius.sm,
    height: hp(30),
    width: wp(80),
    justifyContent: 'center',
    alignItems: 'center',
  },
  giveBtnMissed: {
    backgroundColor: colors.red,
  },
  giveBtnText: {
    color: colors.white,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
  },
  done: {
    marginTop: hp(6),
    color: colors.mintDark,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
  },
  timelineBtn: {
    alignSelf: 'flex-start',
    marginTop: hp(6),
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: wp(8),
    paddingVertical: hp(5),
    backgroundColor: colors.white,
  },
  timelineText: {
    marginLeft: wp(3),
    color: colors.blue,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
  },
  doseRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dotRow: {
    flexDirection: 'row',
    marginRight: wp(8),
  },
  dot: {
    width: wp(18),
    height: hp(5),
    borderRadius: wp(8),
    marginRight: wp(4),
  },
  doseText: {
    fontSize: fonts.size.font10,
    color: colors.t2,
    fontFamily: fonts.type.semiBold,
  },
  progressWrap: {
    marginTop: hp(8),
  },
  progressTitle: {
    color: colors.t3,
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.regular,
    marginBottom: hp(4),
  },
  progressTrack: {
    height: hp(2.6),
    borderRadius: hp(3),
    backgroundColor: colors.border,
  },
  progressFill: {
    height: hp(2.6),
    borderRadius: hp(3),
  },
  progressMetaRow: {
    marginTop: hp(4),
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressMeta: {
    fontSize: fonts.size.font10,
    color: colors.t3,
    fontFamily: fonts.type.regular,
  },
  meta: {
    marginTop: hp(6),
    fontSize: fonts.size.font10,
    color: colors.t3,
    fontFamily: fonts.type.regular,
  },
});

