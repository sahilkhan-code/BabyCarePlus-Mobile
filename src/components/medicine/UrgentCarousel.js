import React, { useMemo } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import moment from 'moment';
import { colors, radius, shadow } from '../../constants/medicineColors';
import fonts from '../../theme/fonts';
import { hp, wp } from '../Common/HeightWidthRation';

function CarouselCard({ card, onPress }) {
  const buildSubText = (med, fallback) => {
    if (!med) return fallback;
    const reasonPart = med.reason ? `for ${med.reason}` : '';
    const dosagePart = med.dosageAmount && med.dosageUnit ? ` · ${med.dosageAmount} ${med.dosageUnit}` : '';
    return `${reasonPart}${dosagePart}`.trim().replace(/^·\s*/, '') || fallback;
  };

  const cfg = {
    MISSED: {
      colors: [colors.red, '#E84040'],
      title: card?.medicine?.name || 'Missed dose',
      sub: buildSubText(card?.medicine, 'Needs attention'),
      meta: `MISSED · ${moment(card?.scheduledAt).fromNow()}`,
      cta: 'View dose ->',
    },
    UPCOMING: {
      colors: [colors.blue, '#2D65D8'],
      title: card?.medicine?.name || 'Pending dose',
      sub: buildSubText(card?.medicine, 'Pending'),
      meta: `DUE · ${moment(card?.scheduledAt).format('h:mm A')}`,
      cta: 'View dose ->',
    },
    ALL_GOOD: {
      colors: [colors.mint, colors.mintDark],
      title: 'All caught up',
      sub: 'No missed doses right now',
      meta: card?.next ? `Next ${moment(card.next).format('h:mm A')}` : 'Keep going',
      cta: '',
    },
  }[card.type];

  return (
    <LinearGradient colors={cfg.colors} style={styles.card}>
      <Text style={styles.meta}>{cfg.meta}</Text>
      <Text style={styles.title} numberOfLines={1}>{cfg.title}</Text>
      <Text style={styles.sub} numberOfLines={1}>{cfg.sub}</Text>
      {cfg.cta ? (
        <TouchableOpacity style={styles.cta} onPress={onPress}>
          <Text style={styles.ctaText}>{cfg.cta}</Text>
        </TouchableOpacity>
      ) : null}
    </LinearGradient>
  );
}

export default function UrgentCarousel({ missed = [], upcoming = [], onDosePress }) {
  const data = useMemo(() => {
    const rows = [];
    missed.forEach((d) => rows.push({ key: `m-${d.id}`, type: 'MISSED', ...d }));
    upcoming.forEach((d) => rows.push({ key: `u-${d.id}`, type: 'UPCOMING', ...d }));
    if (!rows.length) rows.push({ key: 'ok', type: 'ALL_GOOD' });
    return rows;
  }, [missed, upcoming]);

  return (
    <FlatList
      horizontal
      data={data}
      keyExtractor={(item) => item.key}
      contentContainerStyle={styles.list}
      showsHorizontalScrollIndicator={false}
      renderItem={({ item }) => (
        <View>
          <CarouselCard card={item} onPress={() => item.id && onDosePress && onDosePress(item)} />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    paddingRight: wp(8),
  },
  card: {
    minWidth: wp(240),
    borderRadius: radius.xl,
    paddingHorizontal: wp(14),
    paddingVertical: hp(12),
    marginRight: wp(10),
    ...shadow.card,
  },
  meta: {
    color: '#FFECEC',
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font10,
    marginBottom: hp(5),
  },
  title: {
    color: colors.white,
    fontFamily: fonts.type.bold,
    fontSize: fonts.size.font20,
  },
  sub: {
    color: '#F9FBFF',
    fontFamily: fonts.type.regular,
    fontSize: fonts.size.font11,
    marginTop: hp(2),
  },
  cta: {
    marginTop: hp(10),
    alignSelf: 'flex-start',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
    paddingHorizontal: wp(14),
    paddingVertical: hp(7),
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  ctaText: {
    color: colors.white,
    fontFamily: fonts.type.semiBold,
    fontSize: fonts.size.font12,
  },
});
