import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import calculateAge from '../../utils/calculateAge';
import images from '../../utils/images';
import { CustomActions } from '../Common/customActions';
import colors from '../../theme/colors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../Common/HeightWidthRation';
import resolveMediaUri from '../../utils/resolveMediaUri';

export default function ChildCard({
  child,
  isActive,
  onSelect,
  onDelete,
  onEdit,
  onCollaborate,
  canEdit = true,
  addStyle,
}) {
  const age = calculateAge(child.dateOfBirth);
  const [showCustomActions, setShowCustomActions] = useState(false);

  const customActions = canEdit ? [
    {
      label: 'Edit',
      onPress: () => { setShowCustomActions(false); onEdit(child); },
    },
  ] : [];

  if (child.accessRole === 'OWNER') {
    customActions.push({
      label: 'Delete',
      onPress: () => { setShowCustomActions(false); onDelete(child.id); },
      destructive: true,
    });
  }

  return (
    <TouchableOpacity
      onPress={onSelect}
      onLongPress={() => {
        if (customActions.length) setShowCustomActions(true);
      }}
      style={[
        styles.card,
        isActive && styles.activeCard,
        addStyle,
      ]}
    >
      <Image
        source={
          child.profilePic
            ? { uri: resolveMediaUri(child.profilePic) }
            : images.babyProfile
        }
        style={[
          styles.avatar,
          isActive && styles.activeAvatar,
        ]}
      />

      <View style={styles.info}>
        <Text
          style={[
            styles.name,
            isActive && styles.activeName,
          ]}
        >
          {child.name}
        </Text>

        <Text
          style={[
            styles.meta,
            isActive && styles.activeMeta,
          ]}
        >
          {child.gender} | {age}
        </Text>
        <Text style={[styles.role, isActive && styles.activeMeta]}>
          Access: {child?.accessRole || 'VIEWER'}
        </Text>
      </View>

      <TouchableOpacity onPress={() => onCollaborate?.(child)} style={[styles.collabBtn, isActive && { backgroundColor: colors.whiteFF }]}>
        <Text style={[styles.collabBtnText, isActive && { color: colors.blueTheme }]}>Collaborate</Text>
      </TouchableOpacity>

      <CustomActions
        visible={showCustomActions}
        options={customActions}
        onCancel={() => setShowCustomActions(false)}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    padding: hp(12),
    borderRadius: 12,
    backgroundColor: colors.whiteFF,
    marginBottom: hp(10),
    alignItems: 'center',
    elevation: 4,
    borderWidth: 0.2,
    borderColor: colors.greyD1
  },

  activeCard: {
    backgroundColor: colors.blueTheme,
  },

  avatar: {
    width: wp(65),
    height: hp(50),
    borderRadius: 50,
    marginRight: hp(12),
    resizeMode: 'contain',
    borderWidth: 1,
    borderColor: colors.greyD1,
    backgroundColor: colors.whiteFF,
  },

  activeAvatar: {
    borderColor: colors.whiteFF,
  },

  info: {
    flex: 1,
  },

  name: {
    fontSize: fonts.size.font16,
    fontFamily: fonts.type.semiBold,
    color: colors.black07,
  },

  meta: {
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font12,
    color: colors.grey71,
  },
  role: {
    fontSize: fonts.size.font10,
    color: colors.grey71,
  },
  collabBtn: {
    borderWidth: 1,
    borderColor: colors.blueTheme,
    borderRadius: 999,
    paddingHorizontal: wp(10),
    paddingVertical: hp(5),
  },
  collabBtnText: {
    color: colors.blueTheme,
    fontSize: fonts.size.font10,
    fontFamily: fonts.type.semiBold,
  },

  activeName: {
    color: colors.whiteFF,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font16,
  },

  activeMeta: {
    color: colors.whiteFF,
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font12,
  },
});
