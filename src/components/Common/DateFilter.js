import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { wp, hp } from '../Common/HeightWidthRation';

export default function DateFilter({
  fromDate,
  toDate,
  onPressFrom,
  onPressTo,
  onClear,
}) {
  const formatDate = date => {
    if (!date) return '--';
    return new Date(date).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
    });
  };

  return (
    <View style={styles.container}>
      {/* FROM */}
      <TouchableOpacity style={styles.dateBlock} onPress={onPressFrom}>
        <Text style={styles.label}>From</Text>
        <Text style={styles.dateText}>{formatDate(fromDate)}</Text>
      </TouchableOpacity>

      {/* ARROW */}
      <Icon
        name="arrow-right"
        size={18}
        color={colors.grey6A}
        style={styles.arrow}
      />

      {/* TO */}
      <TouchableOpacity style={styles.dateBlock} onPress={onPressTo}>
        <Text style={styles.label}>To</Text>
        <Text style={styles.dateText}>{formatDate(toDate)}</Text>
      </TouchableOpacity>

      {/* CLEAR */}
      {!!(fromDate || toDate) && (
        <TouchableOpacity style={styles.clearBtn} onPress={onClear}>
          <Text style={{ color: colors.whiteFF,fontFamily: fonts.type.semiBold,fontSize: fonts.size.font12,marginTop:hp(3) }}>Clear</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.whiteFF,
    borderRadius: 50,
    paddingHorizontal: wp(14),
    marginBottom: hp(14),
    height:hp(50),
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    justifyContent:'space-between'
  },

  dateBlock: {
    alignItems: 'flex-start',
    paddingHorizontal: wp(6),
  },

  label: {
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.medium,
    color: colors.grey6A,
    marginBottom: hp(2),
  },

  dateText: {
    fontSize: fonts.size.font14,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
  },

  arrow: {
    marginHorizontal: wp(10),
  },

  clearBtn: {
    marginLeft: wp(12),
    height: hp(35),
    width: hp(50),
    borderRadius: 15,
    backgroundColor: colors.blueTheme,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
