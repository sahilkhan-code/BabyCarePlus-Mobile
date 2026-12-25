import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import moment from 'moment';
import DateTimePicker from '@react-native-community/datetimepicker';
import { hp, wp } from './HeightWidthRation';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';

export default function AppDateTimePicker({
  label,
  value,
  onChange,
  minDate,
  maxDate,
}) {
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [timeVisible, setTimeVisible] = useState(false);
  const [tempDate, setTempDate] = useState(null);

  /* ---------------- DATE SELECTED ---------------- */
  const onDateSelect = (day) => {
    const selectedDate = day.dateString;
    setTempDate(selectedDate);
    setCalendarVisible(false);
    setTimeVisible(true);
  };

  /* ---------------- TIME SELECTED ---------------- */
  const onTimeSelect = (event, selectedTime) => {
    setTimeVisible(false);
    if (event.type === 'dismissed' || !selectedTime) return;

    const datePart = tempDate || moment().format('YYYY-MM-DD');
    const timePart = moment(selectedTime).format('HH:mm');

    const finalDateTime = `${datePart}T${timePart}:00`;
    onChange(finalDateTime);
  };

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}

      <TouchableOpacity
        style={styles.input}
        onPress={() => setCalendarVisible(true)}
        activeOpacity={0.8}
      >
        <Text style={styles.value}>
          {value
            ? moment(value).format('DD MMM YYYY, hh:mm A')
            : 'Select date & time'}
        </Text>
      </TouchableOpacity>

      {/* ---------------- CALENDAR ---------------- */}
      <Modal
        visible={calendarVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCalendarVisible(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.calendarBox}>
            <Calendar
              onDayPress={onDateSelect}
              minDate={minDate}
              maxDate={maxDate}
              markedDates={
                tempDate
                  ? {
                    [tempDate]: {
                      selected: true,
                      selectedColor: colors.blueTheme,
                    },
                  }
                  : {}
              }
              theme={{
                todayTextColor: colors.redC1,
                selectedDayBackgroundColor: colors.blueTheme,
                arrowColor: colors.blueTheme,
                todayBackgroundColor: colors.backgroundF5F7,
              }}
            />

            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setCalendarVisible(false)}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ---------------- TIME PICKER ---------------- */}
      {timeVisible && (
        <DateTimePicker
          mode="time"
          value={new Date()}
          is24Hour={false}
          display="default"
          onChange={onTimeSelect}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: hp(6),
  },
  label: {
    fontSize: fonts.size.font12,
    marginBottom: hp(8),
    fontFamily: fonts.type.medium,
    color: colors.slate600,
  },
  input: {
    height: hp(52),
    borderRadius: hp(12),
    backgroundColor: colors.slate50,
    justifyContent: 'center',
    paddingHorizontal: wp(16),
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  value: {
    fontSize: fonts.size.font15,
    color: colors.slate900,
    fontFamily: fonts.type.medium,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: wp(16),
  },
  calendarBox: {
    backgroundColor: colors.whiteFF,
    borderRadius: hp(16),
    padding: wp(12),
  },
  cancelBtn: {
    alignItems: 'center',
    marginTop: hp(12),
  },
  cancelText: {
    color: colors.blueTheme,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font15,
  },
});
