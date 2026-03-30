import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import images from '../../utils/images';
import { hp, wp } from './HeightWidthRation';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';

function StatCard({ title, value, name }) {

  const hasNoData = () => {
    if (title === 'Next Vaccine') {
      return !value;
    }

    if (title === 'Last Growth') {
      return !value && !name;
    }

    if (title === 'Reminders') {
      return value === null || value === undefined;
    }

    return false;
  };

  const getIcon = () => {
    switch (title) {
      case 'Next Vaccine':
        return images.vaccination;
      case 'Last Growth':
        return images.growth;
      case 'Reminders':
        return images.reminder;
      default:
        return null;
    }
  };

  const getBackgroundColor = () => {
    switch (title) {
      case 'Next Vaccine':
        return '#FFC240';
      case 'Last Growth':
        return '#46B438';
      case 'Reminders':
        return '#87BCDE';
      default:
        return '#ccc';
    }
  };

  return (
    <View style={styles.card}>
      {/* HEADER */}
      <View style={[styles.header, { backgroundColor: getBackgroundColor() }]}>
        <Image source={getIcon()} resizeMode="contain" style={styles.icon} />
        <Text style={styles.title}>{title}</Text>
      </View>

      {/* CONTENT */}
      <View style={styles.content}>
        {hasNoData() ? (
          <View style={styles.centerContent}>
            <Text style={styles.noDataText}>No data available</Text>
          </View>
        ) : title === 'Next Vaccine' ? (
          <View style={styles.centerContentWithMargin}>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ) : title === 'Last Growth' ? (
          <View style={styles.centerContent}>
            <Text style={styles.name}>{`${name} kg`}</Text>
            <Text style={styles.lastGrowthValue}>
              {`last updated on ${value}`}
            </Text>
          </View>
        ) : (
          <View style={styles.centerContent}>
            <Text style={styles.name}>{value} Due Items</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: wp(120),
    backgroundColor: colors.whiteFF,
    borderRadius: wp(10),
    shadowOpacity: 0.05,
    elevation: 4,
  },

  header: {
    height: hp(30),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: wp(10),
    borderTopRightRadius: wp(10),
  },

  title: {
    color: colors.whiteFF,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
    marginLeft: hp(5),
    textAlign: 'center',
  },

  icon: {
    height: hp(15),
    width: hp(15),
  },

  content: {
    height: hp(60),
  },

  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  centerContentWithMargin: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: hp(5),
  },

  name: {
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
    color: colors.black07,
  },

  value: {
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font12,
    marginTop: 4,
    color: colors.redC1,
  },

  lastGrowthValue: {
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font12,
    marginTop: hp(4),
    color: colors.green,
    textAlign: 'center',
  },

  noDataText: {
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font11,
    color: colors.gray6B,
    textAlign: 'center',
    flexWrap: 'wrap',
    width: wp(80),
  },
});

export default StatCard;
