import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import moment from 'moment';
import { hp, wp } from './HeightWidthRation';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';

export default function VaccineCard({
  item,
  onLongPress,
  onPress,
  selectable = false,
  selected = false,
}) {
  const today = moment().startOf('day');
  const due = moment(item.dueDate.slice(0, 10), 'YYYY-MM-DD');
  const isTaken = item.status === 'TAKEN';

  let statusText = 'Upcoming';
  let statusColor = colors.blueTheme;

  if (isTaken) {
    statusText = 'Taken';
    statusColor = colors.green;
  } else if (item.status === 'SKIPPED') {
    statusText = 'Skipped';
  } else if (due.isBefore(today, 'day')) {
    statusText = 'Overdue';
    statusColor = colors.errorColor;
  } else if (due.isSame(today, 'day')) {
    statusText = 'Due Today';
    statusColor = '#F59E0B';
  }

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onLongPress={onLongPress}
      onPress={onPress}
      style={{
        backgroundColor: colors.whiteFF,
        padding: hp(10),
        borderRadius: hp(14),
        marginBottom: hp(10),
        borderLeftWidth: hp(4),
        borderLeftColor: statusColor,
      }}
    >
      <Text style={{ fontSize: fonts.size.font13, fontFamily: fonts.type.bold, marginBottom: hp(5), color: colors.slate900 }}>
        {item.name}
      </Text>

      {selectable ? (
        <View
          style={{
            position: 'absolute',
            top: hp(10),
            right: wp(10),
            width: hp(20),
            height: hp(20),
            borderRadius: hp(10),
            borderWidth: 2,
            borderColor: selected ? colors.blueTheme : colors.greyD1,
            backgroundColor: selected ? colors.blueTheme : colors.whiteFF,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {selected ? (
            <Text style={{ color: colors.whiteFF, fontSize: fonts.size.font10 }}>✓</Text>
          ) : null}
        </View>
      ) : null}

      <Text style={{ fontFamily: fonts.type.regular, fontSize: fonts.size.font12, color: colors.slate700 }}>
        <Text style={{ fontFamily: fonts.type.bold }}>Due Date: </Text>
        {due.format('DD MMM YYYY')}
      </Text>

      <Text style={{ color: statusColor, marginTop: hp(2), fontFamily: fonts.type.regular, fontSize: fonts.size.font12 }}>
        <Text style={{ fontFamily: fonts.type.bold }}>Status: </Text>
        {statusText}
      </Text>

      {item.notes ? (
        <Text style={{ marginTop: hp(4), fontFamily: fonts.type.regular, fontSize: fonts.size.font12, color: colors.slate700 }}>
          <Text style={{ fontFamily: fonts.type.bold }}>Notes: </Text>
          {item.notes}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}
