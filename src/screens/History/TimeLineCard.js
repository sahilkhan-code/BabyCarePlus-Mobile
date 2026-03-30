import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import moment from 'moment';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import styles from './TimeLineCard.styles';

/* -------- helper to get activity config -------- */
const getActivityConfig = (type, payload) => {
  switch (type) {
    case 'feed':
      if (payload.feedType === 'SOLID') {
        return {
          icon: 'food-apple-outline',
          style: styles.feedSolidBg,
          iconColor: '#059669',
          isImage: false,
        };
      }
      return {
        icon: payload.feedType === 'BREASTFEEDING' ? 'mother-heart' : 'baby-bottle-outline',
        style: styles.feedBg,
        iconColor: '#2563EB',
        isImage: false,
      };
    case 'sleep':
      return {
        icon: 'weather-night',
        style: styles.sleepBg,
        iconColor: '#9333EA',
        isImage: false,
      };
    case 'diaper':
      return {
        icon: 'baby-carriage',
        style: styles.diaperBg,
        iconColor: '#D97706',
        isImage: false,
      };
    default:
      return {
        icon: 'star-outline',
        style: { backgroundColor: '#F1F5F9' },
        iconColor: '#64748B',
        isImage: false,
      };
  }
};

export default function TimelineCard({ item, onLongPress }) {
  const timeText = moment(item.time).format('hh:mm A');
  const config = getActivityConfig(item.type, item.payload);

  return (
    <TouchableOpacity
      onLongPress={onLongPress}
      activeOpacity={0.8}
      style={styles.card}
    >
      {/* ICON BOX */}
      <View style={[styles.iconBox, config.style]}>
        {config.isImage ? (
          <Image source={config.image} style={styles.activityImage} resizeMode="contain" />
        ) : (
          <Icon name={config.icon} size={24} color={config.iconColor} />
        )}
      </View>

      {/* CONTENT */}
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.time}>{timeText}</Text>
        </View>

        <View style={styles.bottomRow}>
          <Text style={styles.subtitle}>{item.subtitle}</Text>
        </View>

        {item.note ? (
          <Text style={styles.note} numberOfLines={1}>
            {item.note}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}
