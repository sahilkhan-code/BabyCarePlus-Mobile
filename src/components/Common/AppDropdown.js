import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Pressable,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { hp, wp } from './HeightWidthRation';
import fonts from '../../theme/fonts';
import { useAppTheme, useThemedStyles } from '../../context/AppThemeContext';

export default function AppDropdown({
  label,
  value,
  options = [],
  placeholder = 'Select option',
  onChange,
  sheetTitle,
  addStyle,
}) {
  const [visible, setVisible] = useState(false);
  const { colors } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  const selectedLabel =
    options.find(o => o.value === value)?.label || placeholder;

  return (
    <View style={[styles.container, addStyle]}>
      {/* OUTLINED INPUT */}
      <View style={styles.inputWrapper}>
        {label && (
          <View style={styles.labelWrapper}>
            <Text style={styles.label}>{label}</Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.input}
          onPress={() => setVisible(true)}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.value,
              !value && styles.placeholder,
            ]}
          >
            {selectedLabel}
          </Text>

          <MaterialCommunityIcons
            name="chevron-down"
            size={22}
            color={colors.grey71}
          />
        </TouchableOpacity>
      </View>

      {/* ACTION SHEET */}
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setVisible(false)}>
          <Pressable style={styles.sheet}>
            {sheetTitle && (
              <Text style={styles.sheetTitle}>{sheetTitle}</Text>
            )}

            <FlatList
              data={options}
              keyExtractor={(item) => item.value.toString()}
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <TouchableOpacity
                    style={styles.option}
                    onPress={() => {
                      onChange(item.value);
                      setVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        isSelected && styles.selectedText,
                      ]}
                    >
                      {item.label}
                    </Text>

                    {isSelected && (
                      <MaterialCommunityIcons
                        name="check"
                        size={18}
                        color={colors.blueTheme}
                      />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </Pressable>

          {/* CANCEL */}
          <View style={styles.cancelWrapper}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setVisible(false)}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

/* ---------------- STYLES ---------------- */

const createStyles = (colors) => StyleSheet.create({
  container: {
    marginVertical: hp(10),
  },

  /* INPUT */
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.greyD1,
    borderRadius: 8,
    backgroundColor: colors.whiteFF,
    height: hp(45),
    paddingHorizontal: wp(12),
    position: 'relative',
  },

  labelWrapper: {
    position: 'absolute',
    top: -hp(9),
    left: wp(12),
    backgroundColor: colors.whiteFF,
    paddingHorizontal: wp(6),
    zIndex: 2,
  },

  label: {
    fontSize: fonts.size.font11,
    fontFamily: fonts.type.medium,
    color: colors.grey71,
  },

  input: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  value: {
    fontSize: fonts.size.font14,
    color: colors.black07,
  },

  placeholder: {
    color: colors.grey88,
  },

  /* ACTION SHEET */
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
    paddingBottom: hp(10),
  },

  sheet: {
    backgroundColor: colors.backgroundF5F7,
    borderRadius: 14,
    marginHorizontal: wp(12),
    overflow: 'hidden',
  },

  sheetTitle: {
    textAlign: 'center',
    paddingVertical: hp(12),
    fontSize: fonts.size.font13,
    fontFamily: fonts.type.medium,
    color: colors.grey71,
    borderBottomWidth: 1,
    borderColor: colors.greyD1,
    backgroundColor: colors.whiteFF,
  },

  option: {
    backgroundColor: colors.whiteFF,
    paddingVertical: hp(16),
    paddingHorizontal: wp(18),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderColor: colors.greyD1,
  },

  optionText: {
    fontSize: fonts.size.font15,
    color: colors.black07,
    fontFamily: fonts.type.medium,
  },

  selectedText: {
    color: colors.blueTheme,
    fontFamily: fonts.type.semiBold,
  },

  cancelWrapper: {
    marginTop: hp(8),
    marginHorizontal: wp(12),
  },

  cancelButton: {
    backgroundColor: colors.whiteFF,
    borderRadius: 14,
    paddingVertical: hp(16),
    alignItems: 'center',
  },

  cancelText: {
    fontSize: fonts.size.font15,
    color: colors.blueTheme,
    fontFamily: fonts.type.semiBold,
  },
});
