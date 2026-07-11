import React, { useEffect, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import moment from 'moment';
import { colors, getMedColor, getMedEmoji, radius, shadow } from '../../constants/medicineColors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../Common/HeightWidthRation';
import resolveMediaUri from '../../utils/resolveMediaUri';
import FullScreenImageModal from '../Common/FullScreenImageModal';

const to12h = (hhmm) => {
  if (!hhmm) return '';
  const [hh, mm] = String(hhmm).split(':').map(Number);
  const d = new Date();
  d.setHours(hh, mm, 0, 0);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

export default function MedicineDetailSheet({ visible, onClose, medicine, onEdit, onDelete }) {
  const [anim] = useState(() => new Animated.Value(0));
  const [photoModalVisible, setPhotoModalVisible] = useState(false);

  useEffect(() => {
    if (visible) {
      Animated.timing(anim, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    } else {
      anim.setValue(0);
    }
  }, [visible, anim]);

  const handleClose = () => {
    Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
      if (onClose) onClose();
    });
  };

  if (!medicine) return null;

  const medColor = getMedColor(medicine.colorIndex || 0);
  const emoji = getMedEmoji(medicine.colorIndex || 0);
  const timesList = Array.isArray(medicine.times) ? medicine.times : [];

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [hp(650), 0],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={handleClose} />
        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
          <View style={styles.grabber} />

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.contentPad}>
            {/* Header */}
            <View style={styles.sheetHeader}>
              <View style={styles.titleRow}>
                <View style={[styles.iconWrap, { backgroundColor: `${medColor}22` }]}>
                  <Text style={styles.iconText}>{emoji}</Text>
                </View>
                <View style={styles.titleStack}>
                  <Text style={styles.medName} numberOfLines={1}>{medicine.name}</Text>
                  <Text style={styles.medReason} numberOfLines={1}>for {medicine.reason || 'Care'}</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={handleClose}>
                <Icon name="close" size={wp(20)} color={colors.t2} />
              </TouchableOpacity>
            </View>

            {/* Dosage & Schedule Card */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Dosage & Schedule</Text>

              <View style={styles.infoRow}>
                <Icon name="pill" size={wp(16)} color={colors.blue} style={styles.infoIcon} />
                <View>
                  <Text style={styles.infoLabel}>Dose Amount</Text>
                  <Text style={styles.infoValue}>{medicine.dosageAmount} {medicine.dosageUnit}</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Icon name="calendar-sync" size={wp(16)} color={colors.blue} style={styles.infoIcon} />
                <View>
                  <Text style={styles.infoLabel}>Frequency</Text>
                  <Text style={styles.infoValue}>{medicine.frequency} time{medicine.frequency > 1 ? 's' : ''} daily</Text>
                </View>
              </View>

              {timesList.length > 0 ? (
                <View style={styles.infoRow}>
                  <Icon name="clock-outline" size={wp(16)} color={colors.blue} style={styles.infoIcon} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>Scheduled Times</Text>
                    <View style={styles.timePillsWrap}>
                      {timesList.map((t, idx) => (
                        <View key={`${t}-${idx}`} style={styles.timePill}>
                          <Text style={styles.timeText}>{to12h(t)}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              ) : null}

              {medicine.durationDays || medicine.startDate ? (
                <View style={styles.infoRow}>
                  <Icon name="calendar-range" size={wp(16)} color={colors.blue} style={styles.infoIcon} />
                  <View>
                    <Text style={styles.infoLabel}>Course Duration</Text>
                    <Text style={styles.infoValue}>
                      {medicine.durationDays ? `${medicine.durationDays} days` : 'Ongoing'}
                      {medicine.startDate ? ` (Started ${moment(medicine.startDate).format('MMM D, YYYY')})` : ''}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>

            {/* Optional / Caregiver Info Card */}
            {(medicine.doctorName || medicine.notes || medicine.photoUrl) ? (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Instructions & Prescription</Text>

                {medicine.doctorName ? (
                  <View style={styles.infoRow}>
                    <Icon name="doctor" size={wp(16)} color={colors.orange} style={styles.infoIcon} />
                    <View>
                      <Text style={styles.infoLabel}>Pediatrician / Doctor</Text>
                      <Text style={styles.infoValue}>{medicine.doctorName}</Text>
                    </View>
                  </View>
                ) : null}

                {medicine.notes ? (
                  <View style={styles.infoRow}>
                    <Icon name="information-outline" size={wp(16)} color={colors.orange} style={styles.infoIcon} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.infoLabel}>Instructions / Notes</Text>
                      <Text style={styles.infoValueText}>{medicine.notes}</Text>
                    </View>
                  </View>
                ) : null}

                {medicine.photoUrl ? (
                  <View style={styles.photoSection}>
                    <Text style={styles.detailLabel}>Prescription Photo</Text>
                    <TouchableOpacity onPress={() => setPhotoModalVisible(true)} activeOpacity={0.8}>
                      <Image
                        source={{ uri: resolveMediaUri(medicine.photoUrl) }}
                        style={styles.prescriptionImage}
                        resizeMode="contain"
                      />
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ) : null}

            <FullScreenImageModal
              visible={photoModalVisible}
              onClose={() => setPhotoModalVisible(false)}
              imageUri={medicine?.photoUrl ? resolveMediaUri(medicine.photoUrl) : null}
            />

            {/* Action Buttons */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                onPress={() => {
                  if (onEdit) onEdit(medicine);
                  handleClose();
                }}
                style={styles.editBtnWrap}
              >
                <LinearGradient colors={[colors.mint, colors.mintDark]} style={styles.editBtn}>
                  <Icon name="pencil" size={wp(16)} color={colors.white} />
                  <Text style={styles.actionBtnText}>Edit Details</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  if (onDelete) onDelete(medicine);
                  handleClose();
                }}
                style={styles.deleteBtn}
              >
                <Icon name="trash-can-outline" size={wp(16)} color={colors.red} />
                <Text style={styles.deleteBtnText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: wp(16),
    paddingTop: hp(8),
    maxHeight: '92%',
  },
  grabber: {
    alignSelf: 'center',
    width: wp(44),
    height: hp(5),
    borderRadius: hp(6),
    backgroundColor: colors.border,
    marginBottom: hp(10),
  },
  contentPad: {
    paddingBottom: hp(32),
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(16),
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconWrap: {
    width: wp(46),
    height: wp(46),
    borderRadius: wp(12),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: wp(12),
  },
  iconText: {
    fontSize: fonts.size.font20,
  },
  titleStack: {
    flex: 1,
  },
  medName: {
    color: colors.t1,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font20,
  },
  medReason: {
    color: colors.t3,
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font12,
    marginTop: hp(2),
  },
  closeBtn: {
    width: wp(36),
    height: wp(36),
    borderRadius: wp(18),
    backgroundColor: '#F3F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: wp(12),
    paddingVertical: hp(12),
    marginBottom: hp(14),
    ...shadow.card,
  },
  sectionTitle: {
    color: colors.t1,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font13,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: hp(12),
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
    paddingBottom: hp(6),
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: hp(12),
  },
  infoIcon: {
    marginRight: wp(10),
    marginTop: hp(2),
  },
  infoLabel: {
    color: colors.t3,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font10,
    textTransform: 'uppercase',
  },
  infoValue: {
    color: colors.t1,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font13,
    marginTop: hp(2),
  },
  infoValueText: {
    color: colors.t1,
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font12,
    marginTop: hp(2),
    lineHeight: hp(16),
  },
  timePillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(4),
  },
  timePill: {
    backgroundColor: '#F0F4FF',
    borderRadius: radius.sm,
    paddingHorizontal: wp(10),
    paddingVertical: hp(5),
    marginRight: wp(6),
    marginBottom: hp(6),
  },
  timeText: {
    color: colors.blue,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font11,
  },
  photoSection: {
    marginTop: hp(8),
    borderTopWidth: 1,
    borderTopColor: '#f1f1f1',
    paddingTop: hp(8),
  },
  detailLabel: {
    color: colors.t3,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
    textTransform: 'uppercase',
    marginBottom: hp(6),
  },
  prescriptionImage: {
    width: '100%',
    height: hp(180),
    borderRadius: radius.md,
    backgroundColor: '#F8F9FB',
    marginTop: hp(4),
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: hp(10),
  },
  editBtnWrap: {
    flex: 1,
    marginRight: wp(10),
  },
  editBtn: {
    height: hp(48),
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.lift,
  },
  actionBtnText: {
    color: colors.white,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font14,
    marginLeft: wp(6),
  },
  deleteBtn: {
    width: wp(100),
    height: hp(48),
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.red,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.redLight,
  },
  deleteBtnText: {
    color: colors.red,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font14,
    marginLeft: wp(6),
  },
});
