import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  FlatList,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import moment from 'moment';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../Common/HeightWidthRation';

const ITEM_HEIGHT = hp(34);
const PICKER_VISIBLE_ITEMS = 3;
const PICKER_HEIGHT = ITEM_HEIGHT * PICKER_VISIBLE_ITEMS;

export default function CustomDateTimePicker({ value, onChange }) {
  const initial = value ? new Date(value) : new Date();

  const [tempDate, setTempDate] = useState(initial);
  const [date, setDate] = useState(initial);

  const initHour24 = initial.getHours();
  const [hour, setHour] = useState(initHour24 % 12 || 12);
  const [minute, setMinute] = useState(initial.getMinutes());
  const [ampm, setAmPm] = useState(initHour24 >= 12 ? 'PM' : 'AM');

  const anim = useRef(new Animated.Value(0)).current;
  const [open, setOpen] = useState(false);

  const hourRef = useRef(null);
  const minuteRef = useRef(null);

  /* ---------------- BASE DATA ---------------- */

  const BASE_HOURS = useMemo(
    () => Array.from({ length: 12 }, (_, i) => i + 1),
    []
  );

  const BASE_MINUTES = useMemo(
    () => Array.from({ length: 60 }, (_, i) => i),
    []
  );

  const HOUR_SET_SIZE = BASE_HOURS.length;
  const MINUTE_SET_SIZE = BASE_MINUTES.length;

  const hours = useMemo(
    () => [...BASE_HOURS, ...BASE_HOURS, ...BASE_HOURS],
    [BASE_HOURS]
  );

  const minutes = useMemo(
    () => [...BASE_MINUTES, ...BASE_MINUTES, ...BASE_MINUTES],
    [BASE_MINUTES]
  );

  const getLoopedIndex = (index, size) =>
    ((index % size) + size) % size;

  /* ---------------- OPEN / CLOSE ---------------- */

  const toggle = () => {
    setOpen(!open);
    Animated.timing(anim, {
      toValue: open ? 0 : 1,
      duration: 220,
      useNativeDriver: false,
    }).start();
  };

  /* ---------------- INIT SCROLL POSITION ---------------- */

  useEffect(() => {
    const hIndex = BASE_HOURS.indexOf(hour);
    const mIndex = BASE_MINUTES.indexOf(minute);

    requestAnimationFrame(() => {
      hourRef.current?.scrollToOffset({
        offset: (hIndex + HOUR_SET_SIZE) * ITEM_HEIGHT,
        animated: false,
      });

      minuteRef.current?.scrollToOffset({
        offset: (mIndex + MINUTE_SET_SIZE) * ITEM_HEIGHT,
        animated: false,
      });
    });
  }, [BASE_HOURS, BASE_MINUTES, HOUR_SET_SIZE, MINUTE_SET_SIZE, hour, minute]);

  /* ---------------- HELPERS ---------------- */

  const to24 = (h12, ap) => {
    if (ap === 'AM') return h12 === 12 ? 0 : h12;
    return h12 === 12 ? 12 : h12 + 12;
  };

  const applyChange = (d, h12, m, ap) => {
    const h24 = to24(h12, ap);
    const newDate = new Date(d);
    newDate.setHours(h24);
    newDate.setMinutes(m);
    newDate.setSeconds(0);
    onChange(newDate);
  };

  const onDayPress = day => {
    const d = new Date(day.dateString);
    setDate(d);
    applyChange(d, hour, minute, ampm);
  };

  /* ---------------- SCROLL HANDLERS ---------------- */

  const onHourScrollEnd = e => {
    const rawIndex = Math.round(
      e.nativeEvent.contentOffset.y / ITEM_HEIGHT
    );

    const realIndex = getLoopedIndex(rawIndex, HOUR_SET_SIZE);
    const h = BASE_HOURS[realIndex];

    setHour(h);
    applyChange(date, h, minute, ampm);

    const middleIndex = realIndex + HOUR_SET_SIZE;
    requestAnimationFrame(() => {
      hourRef.current?.scrollToOffset({
        offset: middleIndex * ITEM_HEIGHT,
        animated: false,
      });
    });
  };

  const onMinuteScrollEnd = e => {
    const rawIndex = Math.round(
      e.nativeEvent.contentOffset.y / ITEM_HEIGHT
    );

    const realIndex = getLoopedIndex(rawIndex, MINUTE_SET_SIZE);
    const m = BASE_MINUTES[realIndex];

    setMinute(m);
    applyChange(date, hour, m, ampm);

    const middleIndex = realIndex + MINUTE_SET_SIZE;
    requestAnimationFrame(() => {
      minuteRef.current?.scrollToOffset({
        offset: middleIndex * ITEM_HEIGHT,
        animated: false,
      });
    });
  };

  const toggleAmPm = () => {
    const next = ampm === 'AM' ? 'PM' : 'AM';
    setAmPm(next);
    applyChange(date, hour, minute, next);
  };

  /* ---------------- CANCEL / DONE ---------------- */

  const onCancel = () => {
    setDate(tempDate);
    const h24 = tempDate.getHours();
    setHour(h24 % 12 || 12);
    setMinute(tempDate.getMinutes());
    setAmPm(h24 >= 12 ? 'PM' : 'AM');
    setOpen(false);
  };

  const onDone = () => {
    setTempDate(new Date(date));
    setOpen(false);
  };

  /* ---------------- CALENDAR MARK ---------------- */

  const markedDates = {
    [moment(date).format('YYYY-MM-DD')]: {
      selected: true,
      selectedColor: colors.blueTheme,
    },
  };

  const animatedHeight = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, PICKER_HEIGHT + hp(20)],
  });

  return (
    <View>
      {/* ---------- CALENDAR ---------- */}
      <Calendar
        markedDates={markedDates}
        onDayPress={onDayPress}
        theme={{
          todayTextColor: colors.blueTheme,
          arrowColor: colors.blueTheme,
          textDayFontFamily: fonts.type.regular,
          textMonthFontFamily: fonts.type.semiBold,
          textDayHeaderFontFamily: fonts.type.medium,
        }}
      />

      {/* ---------- TIME HEADER ---------- */}
      <TouchableOpacity
        onPress={toggle}
        style={styles.timeHeader}
        activeOpacity={0.8}
      >
        <Text style={styles.timeHeaderLabel}>Time</Text>
        <Text style={styles.timeHeaderValue}>
          {String(hour).padStart(2, '0')}:
          {String(minute).padStart(2, '0')} {ampm}
        </Text>
      </TouchableOpacity>

      {/* ---------- TIME PICKER ---------- */}
      <Animated.View style={[styles.timeBox, { height: animatedHeight }]}>
        <View style={styles.pickerContainer}>
          {/* CENTER HIGHLIGHT */}
          <View style={styles.centerHighlight} />

          <View style={styles.timeRow}>
            {/* HOUR */}
            <FlatList
              key={i => `h-${i}`}
              ref={hourRef}
              data={hours}
              keyExtractor={i => `h-${i}`}
              showsVerticalScrollIndicator={false}
              snapToInterval={ITEM_HEIGHT}
              decelerationRate="fast"
              contentContainerStyle={styles.listPad}
              onMomentumScrollEnd={onHourScrollEnd}
              renderItem={({ item }) => (
                <View style={styles.item}>
                  <Text
                    style={[
                      styles.itemText,
                      item === hour && styles.itemTextActive,
                    ]}
                  >
                    {String(item).padStart(2, '0')}
                  </Text>
                </View>
              )}
            />

            <Text style={styles.colon}>:</Text>

            {/* MINUTE */}
            <FlatList
              ref={minuteRef}
              data={minutes}
              keyExtractor={i => `m-${i}`}
              showsVerticalScrollIndicator={false}
              snapToInterval={ITEM_HEIGHT}
              decelerationRate="fast"
              contentContainerStyle={styles.listPad}
              onMomentumScrollEnd={onMinuteScrollEnd}
              renderItem={({ item }) => (
                <View style={styles.item}>
                  <Text
                    style={[
                      styles.itemText,
                      item === minute && styles.itemTextActive,
                    ]}
                  >
                    {String(item).padStart(2, '0')}
                  </Text>
                </View>
              )}
            />

            {/* AM PM */}
            <TouchableOpacity onPress={toggleAmPm} style={styles.ampmBox}>
              <Text style={styles.ampmText}>{ampm}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ---------- ACTIONS ---------- */}
        <View style={styles.actionsRow}>
          <TouchableOpacity onPress={onCancel}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onDone}>
            <Text style={styles.doneText}>Done</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  timeHeader: {
    marginTop: hp(12),
    backgroundColor: colors.backgroundF5F7,
    borderRadius: 16,
    padding: wp(12),
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  timeHeaderLabel: {
    fontSize: fonts.size.font12,
    color: colors.grey6A,
  },

  timeHeaderValue: {
    fontSize: fonts.size.font14,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
  },

  timeBox: {
    overflow: 'hidden',
    backgroundColor: colors.backgroundF5F7,
    borderRadius: 16,
    marginTop: hp(6),
  },

  pickerContainer: {
    height: PICKER_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },

  centerHighlight: {
    position: 'absolute',
    top: ITEM_HEIGHT,
    height: ITEM_HEIGHT,
    width: wp(180),
    alignSelf: 'center',
    backgroundColor: colors.whiteFF,
    borderRadius: 8,
    elevation: 2,
    pointerEvents: 'none',
  },

  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: wp(180),
  },

  listPad: {
    paddingVertical: ITEM_HEIGHT,
  },

  item: {
    height: ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
    width: wp(60),
  },

  itemText: {
    fontSize: fonts.size.font14,
    color: colors.grey6A,
  },

  itemTextActive: {
    color: colors.blueTheme,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font16,
  },

  colon: {
    fontSize: fonts.size.font22,
    marginHorizontal: wp(10),
    color: colors.black07,
  },

  ampmBox: {
    marginLeft: wp(16),
    backgroundColor: colors.whiteFF,
    borderRadius: 6,
    elevation: 2,
    height: ITEM_HEIGHT,
    width: wp(50),
    justifyContent: 'center',
    alignItems: 'center',
  },

  ampmText: {
    fontSize: fonts.size.font14,
    fontFamily: fonts.type.semiBold,
    color: colors.blueTheme,
  },

  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: wp(20),
    paddingVertical: hp(10),
  },

  cancelText: {
    fontSize: fonts.size.font14,
    color: colors.grey6A,
  },

  doneText: {
    fontSize: fonts.size.font14,
    fontFamily: fonts.type.semiBold,
    color: colors.blueTheme,
  },
});
