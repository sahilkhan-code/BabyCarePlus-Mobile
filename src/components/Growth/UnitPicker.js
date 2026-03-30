import React, { useState, useRef } from 'react';
import {
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
  UIManager,
  findNodeHandle,
  Dimensions,
} from 'react-native';
import { hp, wp } from '../Common/HeightWidthRation';
import fonts from '../../theme/fonts';
import colors from '../../theme/colors';

function UnitPicker({ value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const triggerRef = useRef(null);

  const toggle = () => {
    if (!open) {
      UIManager.measure(
        findNodeHandle(triggerRef.current),
        (x, y, width, height, pageX, pageY) => {
          const screenHeight = Dimensions.get('window').height;
          const spaceBelow = screenHeight - (pageY + height);
          setOpenUp(spaceBelow < options.length * 36);
          setOpen(true);
        }
      );
    } else {
      setOpen(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      {/* Trigger */}
      <TouchableOpacity
        ref={triggerRef}
        onPress={toggle}
        activeOpacity={0.8}
        style={styles.trigger}
      >
        <Text style={styles.valueText}>{value}</Text>
        <Text style={styles.arrow}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      {/* Inline dropdown */}
      {open && (
        <View
          style={[
            styles.dropdown,
            openUp ? styles.openUp : styles.openDown,
          ]}
        >
          {options.map((opt) => (
            <TouchableOpacity
              key={opt}
              style={styles.option}
              onPress={() => {
                onChange(opt);
                setOpen(false);
              }}
            >
              <Text
                style={[
                  styles.optionText,
                  opt === value && styles.selected,
                ]}
              >
                {opt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

export default UnitPicker;

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    marginLeft: wp(8),
  },

  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    minWidth:wp(60),
    justifyContent:'center',
    height:hp(27),
    width:wp(60)
  },

  valueText: {
    color: '#2563EB',
    fontFamily: fonts.type.regular,
    marginRight: hp(2),
    fontSize:fonts.size.font12
  },

  arrow: {
    fontSize: fonts.size.font12,
    color: '#2563EB',
  },

  dropdown: {
    position: 'absolute',
    backgroundColor: colors.whiteFF,
    borderRadius: 6,
    elevation: 6,
    zIndex: 999,
    minWidth: wp(60),
  },

  openDown: {
    top: hp(25),
    marginTop: hp(7),
  },

  openUp: {
    bottom: '100%',
    marginBottom: hp(5),
  },

  option: {
    // paddingVertical: 8,
    // paddingHorizontal: 12,
    height: hp(27),
    justifyContent: 'center',
    alignItems: 'center',
    // borderBottomWidth: 1,
    // borderColor: colors.greyD1,
    minWidth:wp(60)
  },

  optionText: {
    fontSize: fonts.size.font14,
    fontFamily: fonts.type.regular,
    color: colors.black07,
  },

  selected: {
    color: '#2563EB',
    fontFamily: fonts.type.bold,
  },
});
