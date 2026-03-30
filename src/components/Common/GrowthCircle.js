import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { hp, wp } from './HeightWidthRation';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';

export default function GrowthCircle({
  title,
  value,
  unit,
  color,
  max,
}) {
  const size = hp(110);
  const strokeWidth = hp(10);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const progress = value ? Math.min(value / max, 1) : 0;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <View
      style={{
        backgroundColor: colors.whiteFF,
        borderRadius: hp(20),
        padding: wp(16),
        alignItems: 'center',
        width: '48%',
        marginBottom: hp(16),
        elevation: 4,
      }}
    >
      <Text style={{ fontFamily: fonts.type.bold, marginBottom: hp(10), fontSize: fonts.size.font14, color: colors.slate900 }}>
        {title}
      </Text>

      <View>
        <Svg width={size} height={size}>
          {/* Background */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={colors.slate200}
            strokeWidth={strokeWidth}
            fill="none"
          />

          {/* Progress */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>

        {/* CENTER VALUE */}
        <View
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            right: 0,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: fonts.size.font22, fontFamily: fonts.type.bold, color: colors.slate900 }}>
            {value ?? '-'}
          </Text>
          <Text style={{ color: colors.slate500, fontFamily: fonts.type.medium, fontSize: fonts.size.font12 }}>{unit}</Text>
        </View>
      </View>
    </View>
  );
}
