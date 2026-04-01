import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { hp, wp } from './HeightWidthRation';
import fonts from '../../theme/fonts';

const DEFAULT_PALETTE = {
  textPrimary: '#F8FAFC',
  textMuted: '#94A3B8',
  dotBorder: '#475569',
  dotFilled: '#F8FAFC',
  dotValue: '#F8FAFC',
  keypadBg: '#1E293B',
  keypadText: '#F8FAFC',
  keypadBorder: '#334155',
  actionBg: '#0F172A',
};

const DIGIT_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export default function PinPad({
  value = '',
  maxLength = 4,
  isPinVisible = false,
  onToggleVisibility,
  onDigitPress,
  onBackspacePress,
  disabled = false,
  palette = DEFAULT_PALETTE,
}) {
  const colors = { ...DEFAULT_PALETTE, ...palette };

  const renderDot = (index) => {
    const hasValue = index < value.length;

    return (
      <View
        key={`dot-${index}`}
        style={[
          styles.dot,
          {
            borderColor: colors.dotBorder,
            backgroundColor: hasValue ? colors.dotFilled : 'transparent',
          },
        ]}
      />
    );
  };

  const renderDigitBox = (index) => {
    const hasValue = index < value.length;
    const char = hasValue ? value[index] : '';

    return (
      <View key={`digit-${index}`} style={styles.digitBox}>
        <Text style={[styles.digitText, { color: colors.textPrimary }]}>
          {char}
        </Text>
        <View
          style={[
            styles.underline,
            { backgroundColor: colors.dotBorder },
          ]}
        />
      </View>
    );
  };

  const renderDigitButton = (digit) => (
    <TouchableOpacity
      key={digit}
      activeOpacity={0.85}
      disabled={disabled}
      onPress={() => onDigitPress && onDigitPress(digit)}
      style={[
        styles.keyButton,
        {
          backgroundColor: colors.keypadBg,
          borderColor: colors.keypadBorder,
        },
        disabled ? styles.disabled : null,
      ]}
    >
      <Text style={[styles.keyText, { color: colors.keypadText }]}>
        {digit}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View>
      <View style={styles.dotsHeader}>
        
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onToggleVisibility}
          style={[
            styles.eyeButton,
            { backgroundColor: colors.actionBg },
          ]}
        >
          <Icon
            name={isPinVisible ? 'eye-off-outline' : 'eye-outline'}
            size={wp(18)}
            color={colors.textPrimary}
          />
        </TouchableOpacity>

        <View style={styles.dotsWrap}>
          {isPinVisible
            ? Array.from({ length: maxLength }, (_, i) =>
                renderDigitBox(i)
              )
            : Array.from({ length: maxLength }, (_, i) =>
                renderDot(i)
              )}
        </View>
      </View>

      {/* 🔢 KEYPAD */}
      <View style={styles.keypad}>
        {DIGIT_ROWS.map((row) => (
          <View key={`row-${row.join('')}`} style={styles.keyRow}>
            {row.map(renderDigitButton)}
          </View>
        ))}

        <View style={styles.keyRow}>
          <View style={styles.keyButtonSpacer} />

          {renderDigitButton('0')}

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={disabled || !value.length}
            onPress={onBackspacePress}
            style={[
              styles.keyButton,
              {
                backgroundColor: colors.keypadBg,
                borderColor: colors.keypadBorder,
              },
              (disabled || !value.length) ? styles.disabled : null,
            ]}
          >
            <Icon
              name="backspace-outline"
              size={wp(18)}
              color={colors.keypadText}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dotsHeader: {
    marginTop: hp(16),
    alignItems: 'center',
    justifyContent: 'center',
    height: hp(44),
  },

  eyeButton: {
    position: 'absolute',
    right: 0,
    width: wp(34),
    height: wp(34),
    borderRadius: wp(17),
    alignItems: 'center',
    justifyContent: 'center',
  },

  dotsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  dot: {
    width: wp(16),
    height: wp(16),
    borderRadius: wp(8),
    borderWidth: 1,
    marginHorizontal: wp(11),
  },

  digitBox: {
    width: wp(22),
    alignItems: 'center',
    marginHorizontal: wp(8),
  },

  digitText: {
    fontSize: fonts.size.font18,
    fontFamily: fonts.type.semiBold,
  },

  underline: {
    height: 2,
    width: '100%',
    borderRadius: 2,
  },

  keypad: {
    marginTop: hp(30),
    alignItems: 'center',
  },

  keyRow: {
    flexDirection: 'row',
    marginBottom: hp(12),
  },

  keyButton: {
    width: wp(76),
    height: wp(76),
    borderRadius: wp(50),
    borderWidth: 1,
    marginHorizontal: wp(12),
    alignItems: 'center',
    justifyContent: 'center',
  },

  keyButtonSpacer: {
    width: wp(76),
    height: wp(76),
  },

  keyText: {
    fontSize: fonts.size.font24,
    fontFamily: fonts.type.medium,
    marginTop: hp(6),
  },

  disabled: {
    opacity: 0.45,
  },
});