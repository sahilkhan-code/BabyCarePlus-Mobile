import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { pickMedicinePhoto } from '../../utils/pickMedicinePhoto';
import LinearGradient from 'react-native-linear-gradient';
import resolveMediaUri from '../../utils/resolveMediaUri';
import { getDeviceTimezone } from '../../utils/medicineTimeUtils';
import medicineApi from '../../api/medicineApi';
import { showAlert } from '../../context/AlertContext';
import { colors, radius, shadow } from '../../constants/medicineColors';
import fonts from '../../theme/fonts';
import AppInput from '../Common/AppInput';
import { hp, wp } from '../Common/HeightWidthRation';

const commonMeds = ['Paracetamol', 'Amoxicillin', 'Ibuprofen', 'Vitamin D3', 'Zinc', '+ Custom'];
const units = ['mg', 'ml', 'tablet', 'drop', 'sachet'];
const unitDefaults = { mg: '250', ml: '5', tablet: '1', drop: '2', sachet: '1' };
const reasons = ['Fever', 'Teething', 'Ear Infection', 'Cold', 'Supplement', '+ Other'];
const freqOptions = [1, 2, 3, 4];
const durationOptions = [3, 5, 7];

const presets = {
  1: ['08:00'],
  2: ['08:00', '20:00'],
  3: ['08:00', '14:00', '20:00'],
  4: ['06:00', '12:00', '18:00', '22:00'],
};

const to12h = (hhmm) => {
  const [hh, mm] = String(hhmm).split(':').map(Number);
  const d = new Date();
  d.setHours(hh, mm, 0, 0);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};
const to24h = (date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

const buildTimesByCount = (count) => {
  const n = Math.max(1, Math.min(8, Number(count || 1)));
  if (presets[n]) return presets[n];
  const arr = [];
  for (let i = 0; i < n; i += 1) {
    const hour = Math.round((24 / n) * i) % 24;
    arr.push(`${String(hour).padStart(2, '0')}:00`);
  }
  return arr;
};

const ensureHHMM = (t) => {
  if (!t) return null;
  if (/^\d{2}:\d{2}$/.test(t)) return t;
  try {
    const d = new Date(`1970-01-01T${t}`);
    if (Number.isNaN(d.getTime())) return null;
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch (e) {
    return null;
  }
};

function Chip({ label, active, onPress, type = 'default' }) {
  const palette = {
    default: [colors.border, colors.white, colors.t2],
    mint: [colors.mint, colors.mintLight, colors.mintDark],
    blue: [colors.blue, colors.blueLight, colors.blue],
    orange: [colors.orange, colors.orangeLight, colors.orange],
    purple: [colors.purple, colors.purpleLight, colors.purple],
  }[type];
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        active && {
          borderColor: palette[0],
          backgroundColor: palette[1],
        },
      ]}
    >
      <Text style={[styles.chipText, active && { color: palette[2], fontFamily: fonts.type.semiBold }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function AddMedicineSheet({ visible, onClose, childId, onSaved, editingMedicine }) {
  const [anim] = useState(() => new Animated.Value(0));
  const [name, setName] = useState('');
  const [customMedMode, setCustomMedMode] = useState(false);
  const [amount, setAmount] = useState(unitDefaults.ml);
  const [unit, setUnit] = useState('ml');
  const [reason, setReason] = useState('Fever');
  const [customReason, setCustomReason] = useState('');
  const [frequency, setFrequency] = useState(1);
  const [customFrequency, setCustomFrequency] = useState('');
  const [times, setTimes] = useState(buildTimesByCount(1));
  const [duration, setDuration] = useState(5);
  const [customDuration, setCustomDuration] = useState('');
  const [optionalOpen, setOptionalOpen] = useState(false);
  const [doctorName, setDoctorName] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const photoUri = selectedPhoto?.uri || resolveMediaUri(editingMedicine?.photoUrl);
  const savingRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [pickerIdx, setPickerIdx] = useState(-1);

  const isEditing = !!editingMedicine?.id;

  const resolvedDuration = useMemo(
    () => (duration === 'custom' ? Number(customDuration || 0) : Number(duration || 0)),
    [duration, customDuration]
  );
  const resolvedFrequency = useMemo(
    () => (frequency === 'custom' ? Number(customFrequency || 0) : Number(frequency || 0)),
    [frequency, customFrequency]
  );

  const resetForm = () => {
    setName('');
    setCustomMedMode(false);
    setAmount(unitDefaults.ml);
    setUnit('ml');
    setReason('Fever');
    setCustomReason('');
    setFrequency(1);
    setCustomFrequency('');
    setTimes(buildTimesByCount(1));
    setDuration(5);
    setCustomDuration('');
    setOptionalOpen(false);
    setDoctorName('');
    setNotes('');
    setSelectedPhoto(null);
    setSaving(false);
    setPickerIdx(-1);
  };

  const hydrateFromMedicine = useCallback(() => {
    if (!editingMedicine) {
      resetForm();
      return;
    }
    const medName = editingMedicine?.name || '';
    const isCommon = commonMeds.includes(medName);
    const medReason = editingMedicine?.reason || 'Fever';
    const isKnownReason = reasons.includes(medReason);
    const medUnit = editingMedicine?.dosageUnit || 'ml';
    const medAmount = editingMedicine?.dosageAmount !== undefined ? String(editingMedicine.dosageAmount) : unitDefaults[medUnit] || '1';
    const medTimes = Array.isArray(editingMedicine?.times)
      ? editingMedicine.times.map(ensureHHMM).filter(Boolean)
      : [];

    setName(medName);
    setCustomMedMode(!isCommon);
    setUnit(medUnit);
    setAmount(medAmount);

    setReason(isKnownReason ? medReason : '+ Other');
    setCustomReason(isKnownReason ? '' : medReason);

    const freq = Number(editingMedicine?.frequency || 1);
    if (freqOptions.includes(freq)) {
      setFrequency(freq);
      setCustomFrequency('');
    } else {
      setFrequency('custom');
      setCustomFrequency(String(freq));
    }

    setTimes(medTimes.length ? medTimes : buildTimesByCount(freq));

    const dur = Number(editingMedicine?.durationDays || 5);
    if (durationOptions.includes(dur)) {
      setDuration(dur);
      setCustomDuration('');
    } else {
      setDuration('custom');
      setCustomDuration(String(dur));
    }

    setDoctorName(editingMedicine?.doctorName || '');
    setNotes(editingMedicine?.notes || '');
    setSelectedPhoto(null);
    setOptionalOpen(!!(editingMedicine?.doctorName || editingMedicine?.notes || editingMedicine?.photoUrl));
    setSaving(false);
    setPickerIdx(-1);
  }, [editingMedicine]);

  const open = () => Animated.timing(anim, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  const close = () => {
    if (savingRef.current) return;
    dismiss();
  };
  const dismiss = () =>
    Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
      savingRef.current = false;
      resetForm();
      if (onClose) onClose();
    });

  useEffect(() => {
    if (visible && !savingRef.current) {
      hydrateFromMedicine();
    }
  }, [visible, hydrateFromMedicine]);

  const onPickPhoto = async () => {
    try {
      const photo = await pickMedicinePhoto();
      if (photo) setSelectedPhoto(photo);
    } catch (error) {
      showAlert({
        title: 'Cannot attach photo',
        message: error instanceof RangeError ? error.message : 'Check photo access or choose another image.',
      });
    }
  };

  const onUnitSelect = (nextUnit) => {
    const prevDefault = unitDefaults[unit] || '';
    const nextDefault = unitDefaults[nextUnit] || '';
    setUnit(nextUnit);
    if (!amount || amount === prevDefault) {
      setAmount(nextDefault);
    }
  };

  const save = async () => {
    if (!editingMedicine?.timeZone && !getDeviceTimezone()) {
      showAlert({ title: 'Time zone unavailable', message: 'Check the time zone in device settings and try again.' });
      return false;
    }
    const finalReason = reason === '+ Other' ? customReason.trim() : reason;
    if (!name.trim() || !amount || !resolvedDuration || !childId || !resolvedFrequency) {
      showAlert({ title: 'Required fields', message: 'Please add medicine name, amount, frequency and duration.' });
      return false;
    }
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0 ||
        !Number.isInteger(resolvedDuration) || resolvedDuration <= 0 ||
        !Number.isInteger(resolvedFrequency) || resolvedFrequency <= 0) {
      showAlert({ title: 'Invalid schedule', message: 'Enter a positive amount and whole numbers for days and doses per day.' });
      return false;
    }
    if (!finalReason) {
      showAlert({ title: 'Reason required', message: 'Please type custom reason.' });
      return false;
    }
    if (times.length !== resolvedFrequency || new Set(times).size !== times.length) {
      showAlert({ title: 'Times mismatch', message: 'Please keep one time per daily dose.' });
      return false;
    }

    const payload = {
      childId,
      name: name.trim(),
      dosageAmount: Number(amount),
      dosageUnit: unit,
      reason: finalReason,
      frequency: resolvedFrequency,
      times,
      durationDays: Number(resolvedDuration),
      doctorName: doctorName.trim() || null,
      notes: notes.trim() || null,
    };
    let res;
    if (selectedPhoto) {
      const formData = new FormData();
      formData.append('childId', String(payload.childId));
      formData.append('name', payload.name);
      formData.append('dosageAmount', String(payload.dosageAmount));
      formData.append('dosageUnit', payload.dosageUnit);
      formData.append('reason', payload.reason || '');
      formData.append('frequency', String(payload.frequency));
      formData.append('times', JSON.stringify(payload.times));
      formData.append('durationDays', String(payload.durationDays));
      formData.append('doctorName', payload.doctorName || '');
      formData.append('notes', payload.notes || '');
      formData.append('photo', selectedPhoto);

      res = isEditing
        ? await medicineApi.updateMedicine(editingMedicine.id, formData, { multipart: true })
        : await medicineApi.createMedicine(formData, { multipart: true });
    } else {
      res = isEditing
        ? await medicineApi.updateMedicine(editingMedicine.id, payload)
        : await medicineApi.createMedicine(payload);
    }

    if (!res?.success) {
      showAlert({ title: 'Save failed', message: res?.error || 'Unable to save medicine.' });
      return false;
    }
    return true;
  };

  const submit = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    let saved = false;
    try {
      saved = await save();
      if (saved) await onSaved?.();
    } catch {
      showAlert(saved
        ? { title: 'Medicine saved', message: 'Refresh the list to see the changes.' }
        : { title: 'Save failed', message: 'Check the medicine list before retrying.' });
    } finally {
      if (saved) dismiss();
      else {
        savingRef.current = false;
        setSaving(false);
      }
    }
  };

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [hp(620), 0] });

  return (
    <Modal visible={visible} transparent animationType="none" onShow={() => visible && open()} onRequestClose={close} >
      <View style={styles.backdrop}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={close} />
        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
          <View style={styles.grabber} />
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.contentPad}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{isEditing ? 'Edit Medicine' : 'Add Medicine'}</Text>
              <Text style={styles.stepText}>Step 1 of 1</Text>
            </View>

            <Text style={styles.label}>Medicine Name</Text>
            <TextInput style={styles.input} placeholder="Type or pick below..." value={name} onChangeText={setName} placeholderTextColor={colors.t3} />
            <View style={styles.wrapRow}>
              {commonMeds.map((item) => (
                <Chip
                  key={item}
                  label={item}
                  type="blue"
                  active={(item === '+ Custom' && customMedMode) || (!customMedMode && name === item)}
                  onPress={() => {
                    if (item === '+ Custom') {
                      setCustomMedMode(true);
                      if (commonMeds.includes(name)) setName('');
                      return;
                    }
                    setCustomMedMode(false);
                    setName(item);
                  }}
                />
              ))}
            </View>
            {customMedMode ? (
              <AppInput
                label="Custom Medicine"
                placeholder="Enter custom medicine name"
                value={name}
                onChangeText={setName}
              />
            ) : null}

            <Text style={styles.label}>Dose Amount</Text>
            <View style={styles.amountRow}>
              <TextInput
                style={[styles.input, styles.amountInput]}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                placeholder={unitDefaults[unit] || '1'}
                placeholderTextColor={colors.t3}
              />
              <View style={styles.amountUnit}>
                <Text style={styles.unitValue}>{unit}</Text>
                <Text style={styles.unitCaption}>Unit</Text>
              </View>
            </View>
            <View style={styles.wrapRow}>
              {units.map((u) => (
                <Chip key={u} label={u} type="blue" active={unit === u} onPress={() => onUnitSelect(u)} />
              ))}
            </View>

            <Text style={styles.label}>Reason</Text>
            <View style={styles.wrapRow}>
              {reasons.map((r) => (
                <Chip key={r} label={r} type="orange" active={reason === r} onPress={() => setReason(r)} />
              ))}
            </View>
            {reason === '+ Other' ? (
              <AppInput
                label="Custom Reason"
                placeholder="Why this medicine?"
                value={customReason}
                onChangeText={setCustomReason}
              />
            ) : null}

            <Text style={styles.label}>Times Per Day</Text>
            <Text>Schedule time zone: {editingMedicine?.timeZone || getDeviceTimezone() || 'Unavailable'}</Text>
            <View style={styles.wrapRow}>
              {freqOptions.map((f) => (
                <Chip
                  key={f}
                  label={`${f}x`}
                  type="blue"
                  active={frequency === f}
                  onPress={() => {
                    setFrequency(f);
                    setCustomFrequency('');
                    setTimes(buildTimesByCount(f));
                  }}
                />
              ))}
              <Chip label="Custom" type="blue" active={frequency === 'custom'} onPress={() => setFrequency('custom')} />
            </View>
            {frequency === 'custom' ? (
              <AppInput
                label="Custom Frequency"
                value={customFrequency}
                onChangeText={(v) => {
                  setCustomFrequency(v);
                  setTimes(buildTimesByCount(v));
                }}
                keyboardType="numeric"
                placeholder="Times per day (e.g. 5)"
              />
            ) : null}
            <View style={styles.wrapRow}>
              {times.map((t, idx) => (
                <TouchableOpacity key={`${t}-${idx}`} style={styles.timePill} onPress={() => setPickerIdx(idx)}>
                  <Text style={styles.timeText}>{to12h(t)}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.addTimePill}
                onPress={() => {
                  if (times.length >= 8) return;
                  const next = [...times, '08:00'];
                  setTimes(next);
                  setPickerIdx(next.length - 1);
                }}
              >
                <Text style={styles.addTimeText}>+ Add Time</Text>
              </TouchableOpacity>
            </View>
            {pickerIdx > -1 && times[pickerIdx] ? (
              <DateTimePicker
                value={new Date(`1970-01-01T${times[pickerIdx]}:00`)}
                mode="time"
                onChange={(e, picked) => {
                  if (e.type === 'dismissed' || !picked) {
                    setPickerIdx(-1);
                    return;
                  }
                  const next = [...times];
                  next[pickerIdx] = to24h(picked);
                  setTimes(next);
                  setPickerIdx(-1);
                }}
              />
            ) : null}

            <Text style={styles.label}>Duration</Text>
            <View style={styles.wrapRow}>
              {durationOptions.map((d) => (
                <Chip key={d} label={`${d} days`} type="purple" active={duration === d} onPress={() => setDuration(d)} />
              ))}
              <Chip label="Custom" type="purple" active={duration === 'custom'} onPress={() => setDuration('custom')} />
            </View>
            {duration === 'custom' ? (
              <AppInput label="Custom Duration" value={customDuration} onChangeText={setCustomDuration} keyboardType="numeric" placeholder="Custom days" />
            ) : null}

            <TouchableOpacity style={styles.optionalBtn} onPress={() => setOptionalOpen((v) => !v)}>
              <Text style={styles.optionalBtnText}>{optionalOpen ? 'Hide Optional Fields' : 'Show Optional Fields'}</Text>
            </TouchableOpacity>
            {optionalOpen ? (
              <View style={styles.optionalWrap}>
                <AppInput
                  label="Doctor Name"
                  value={doctorName}
                  onChangeText={setDoctorName}
                  placeholder="Doctor name"
                />
                <AppInput
                  label="Notes"
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="e.g. give with food"
                  multiline
                  addStyle={styles.notesInputText}
                  addStyleContainer={styles.notesInputWrap}
                />
                <TouchableOpacity style={styles.photoBtn} disabled={saving} onPress={onPickPhoto}>
                  <Text style={styles.photoBtnText}>{photoUri ? 'Change Prescription Photo' : 'Add Prescription Photo'}</Text>
                </TouchableOpacity>
                {photoUri ? (
                  <Image source={{ uri: photoUri }} resizeMode="contain" style={styles.photoPreview}
                    accessibilityLabel="Prescription photo preview" />
                ) : null}
              </View>
            ) : null}

            <TouchableOpacity
              disabled={saving}
              onPress={submit}
              style={styles.saveWrap}
            >
              <LinearGradient colors={[colors.mint, colors.mintDark]} style={styles.saveBtn}>
                <Text style={styles.saveText}>{saving ? 'Saving...' : isEditing ? 'Update Medicine' : 'Save Medicine & Set Reminders'}</Text>
              </LinearGradient>
            </TouchableOpacity>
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
    paddingBottom: hp(24),
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(6),
  },
  sheetTitle: {
    color: colors.t1,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font24,
  },
  stepText: {
    color: colors.t3,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font10,
  },
  label: {
    color: colors.t3,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
    textTransform: 'uppercase',
    marginTop: hp(10),
    marginBottom: hp(6),
  },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: wp(12),
    paddingVertical: hp(11),
    color: colors.t1,
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font14,
    ...shadow.card,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(8),
  },
  chip: {
    paddingHorizontal: wp(12),
    paddingVertical: hp(8),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    marginRight: wp(8),
    marginBottom: hp(8),
  },
  chipText: {
    color: colors.t2,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font11,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  amountInput: {
    flex: 1,
    marginRight: wp(8),
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font25,
  },
  amountUnit: {
    width: wp(88),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: wp(10),
    justifyContent: 'center',
  },
  unitValue: {
    color: colors.t1,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font20,
  },
  unitCaption: {
    color: colors.t3,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font10,
  },
  timePill: {
    backgroundColor: colors.t1,
    borderRadius: radius.sm,
    paddingHorizontal: wp(12),
    paddingVertical: hp(8),
    marginRight: wp(8),
    marginBottom: hp(8),
  },
  timeText: {
    color: colors.white,
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font11,
  },
  addTimePill: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: wp(12),
    paddingVertical: hp(8),
    marginRight: wp(8),
    marginBottom: hp(8),
    backgroundColor: colors.white,
  },
  addTimeText: {
    color: colors.t2,
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font11,
  },
  optionalBtn: {
    marginTop: hp(10),
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.blueLight,
    alignItems: 'center',
    paddingVertical: hp(10),
  },
  optionalBtnText: {
    color: colors.blue,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
  },
  optionalWrap: {
    marginTop: hp(6),
  },
  notesInputWrap: {
    minHeight: hp(76),
    alignItems: 'flex-start',
    paddingTop: hp(10),
    // paddingBottom: hp(8),
  },
  notesInputText: {
    textAlignVertical: 'top',
    minHeight: hp(54),
    width: '100%',
    fontFamily: fonts.type.medium,
    fontSize: fonts.size.font14,
    color: colors.t1,
  },
  photoBtn: {
    marginTop: hp(30),
    borderRadius: radius.md,
    backgroundColor: colors.blueLight,
    paddingVertical: hp(10),
    alignItems: 'center',
  },
  photoBtnText: {
    color: colors.blue,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
  },
  photoPreview: {
    marginTop: hp(8),
    width: '100%',
    height: hp(160),
    borderRadius: radius.md,
  },
  saveWrap: {
    marginTop: hp(14),
  },
  saveBtn: {
    height: hp(52),
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.lift,
  },
  saveText: {
    color: colors.white,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font16,
  },
});

