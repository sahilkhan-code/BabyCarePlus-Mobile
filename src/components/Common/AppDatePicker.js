import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { hp, wp } from './HeightWidthRation';
import moment from 'moment';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 120 }, (_, i) => CURRENT_YEAR - i);

export default function AppDatePicker({
  label,
  value,
  onChange,
  maxDate,
  minDate,
  mode = 'default', // default | dob
  addStyle,
}) {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(mode === 'dob' ? 'YEAR' : 'CALENDAR');
  const [selectedYear, setSelectedYear] = useState(
    value ? moment(value).year() : CURRENT_YEAR
  );

  const openPicker = () => {
    setStep(mode === 'dob' ? 'YEAR' : 'CALENDAR');
    setVisible(true);
  };

  const currentDate = value
    ? moment(value).format('YYYY-MM-DD')
    : mode === 'dob'
      ? moment().year(selectedYear).format('YYYY-MM-DD')
      : moment().format('YYYY-MM-DD');

  const markedDates = {
    [value || moment().format('YYYY-MM-DD')]: {
      selected: true,
      selectedColor: colors.blueTheme,
    },
  };

  return (
    <View style={[styles.container, addStyle]}>
      {/* INPUT */}
      <View style={styles.inputWrapper}>
        {label && (
          <View style={styles.labelWrapper}>
            <Text style={styles.label}>{label}</Text>
          </View>
        )}

        <TouchableOpacity style={styles.input} onPress={openPicker}>
          <Text style={[styles.value, !value && styles.placeholder]}>
            {value ? moment(value).format('DD/MM/YYYY') : 'Select date'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={openPicker}>
          <Icon
            name="calendar-month-outline"
            size={22}
            color={colors.grey71}
          />
        </TouchableOpacity>
      </View>

      {/* MODAL */}
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.calendarBox}>
            {/* YEAR PICKER */}
            {step === 'YEAR' && (
              <>
                <Text style={styles.yearTitle}>Select Year</Text>

                <FlatList
                  data={YEARS}
                  keyExtractor={(item) => item.toString()}
                  showsVerticalScrollIndicator={false}
                  style={{ maxHeight: hp(300) }}
                  initialScrollIndex={YEARS.findIndex(
                    (year) => year === selectedYear
                  )}
                  getItemLayout={(_, index) => ({
                    length: hp(50),
                    offset: hp(50) * index,
                    index,
                  })}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[
                        styles.yearItem,
                        item === selectedYear && styles.yearActive,
                      ]}
                      onPress={() => {
                        setSelectedYear(item);
                        setStep('CALENDAR');
                      }}
                    >
                      <Text
                        style={[
                          styles.yearText,
                          item === selectedYear && styles.yearActiveText,
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  )}
                />
              </>
            )}

            {/* CALENDAR */}
            {step === 'CALENDAR' && (
              <Calendar
                current={currentDate}
                minDate={minDate}
                maxDate={maxDate}
                onDayPress={(day) => {
                  onChange(day.dateString);
                  setVisible(false);
                }}
                markedDates={markedDates}
                theme={{
                  todayTextColor: colors.blueTheme,
                  selectedDayBackgroundColor: colors.blueTheme,
                  arrowColor: colors.blueTheme,
                  textMonthFontFamily: fonts.type.semiBold,
                }}
              />
            )}

            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setVisible(false)}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  container: {
    marginVertical: hp(10),
  },

  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.greyD1,
    borderRadius: 8,
    backgroundColor: colors.whiteFF,
    height: hp(45),
    paddingHorizontal: wp(12),
  },

  labelWrapper: {
    position: 'absolute',
    top: -hp(9),
    left: wp(12),
    backgroundColor: colors.whiteFF,
    paddingHorizontal: wp(6),
  },

  label: {
    fontSize: fonts.size.font11,
    color: colors.grey71,
    fontFamily: fonts.type.medium,
  },

  input: {
    flex: 1,
    justifyContent: 'center',
  },

  value: {
    fontSize: fonts.size.font14,
    color: colors.black07,
  },

  placeholder: {
    color: colors.grey88,
  },

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: hp(16),
  },

  calendarBox: {
    backgroundColor: colors.whiteFF,
    borderRadius: 16,
    padding: hp(12),
  },

  yearTitle: {
    fontSize: fonts.size.font16,
    fontFamily: fonts.type.semiBold,
    textAlign: 'center',
    marginBottom: hp(10),
  },

  yearItem: {
    paddingVertical: hp(10),
    alignItems: 'center',
    height: hp(50),
    justifyContent: 'center',
  },

  yearActive: {
    backgroundColor: colors.blueTheme,
    borderRadius: 6,
  },

  yearText: {
    fontSize: fonts.size.font14,
    color: colors.black07,
  },

  yearActiveText: {
    color: colors.whiteFF,
    fontFamily: fonts.type.semiBold,
  },

  cancelBtn: {
    alignItems: 'center',
    marginTop: hp(12),
  },

  cancelText: {
    color: colors.blueTheme,
    fontFamily: fonts.type.semiBold,
  },
});