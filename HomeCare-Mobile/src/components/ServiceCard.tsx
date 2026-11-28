import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { HomeServiceItem } from '../types';
import { lightPalette, darkPalette } from '../theme/colors';
import { useAuthStore } from '../store/authStore';
import { FloatingWatermark, ScalePressable } from './MotionPrimitives';

const CATEGORY_ICONS: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
  plumbing: 'water-pump',
  electrical: 'flash',
  carpentry: 'hammer-wrench',
  cleaning: 'broom',
  'ac-services': 'air-conditioner',
  painting: 'format-paint',
  'appliance-repair': 'washing-machine',
  'pest-control': 'bug',
};

export function ServiceCard({
  service,
  onPress,
}: {
  service: HomeServiceItem;
  onPress: () => void;
}) {
  const isDark = useAuthStore((s) => s.isDarkMode);
  const c = isDark ? darkPalette : lightPalette;
  const slug = service.category?.slug || '';
  const iconName = CATEGORY_ICONS[slug] || 'wrench';

  return (
    <ScalePressable
      onPress={onPress}
      style={[styles.card, { backgroundColor: c.card, borderColor: c.border, overflow: 'hidden' }]}
    >
      <FloatingWatermark spin={slug === 'ac-services'}>
        <MaterialCommunityIcons name={iconName} size={80} color={c.orange} />
      </FloatingWatermark>
      <View style={[styles.iconBox, { backgroundColor: c.peach }]}>
        <MaterialCommunityIcons name={iconName} size={30} color={c.orange} />
      </View>
      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>
            {service.name}
          </Text>
          {service.emergencyEligible && (
            <View style={styles.emergBadge}>
              <Text style={styles.emergText}>24/7</Text>
            </View>
          )}
        </View>
        <Text style={[styles.cat, { color: c.textSecondary }]} numberOfLines={1}>
          {service.category?.name} · {service.estimatedDurationMinutes} mins
        </Text>
        <View style={styles.bottomRow}>
          <View style={[styles.pricePill, { backgroundColor: c.peach }]}>
            <Text style={[styles.priceText, { color: c.navy }]}>
              Starting at ₹{service.basePrice}
            </Text>
          </View>
          <View style={styles.ratingRow}>
            <MaterialCommunityIcons name="star" size={14} color="#F59E0B" />
            <Text style={[styles.ratingText, { color: c.text }]}>
              {service.averageRating} ({service.totalReviews})
            </Text>
          </View>
        </View>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={20} color={c.textSecondary} />
    </ScalePressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    gap: 14,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  name: { fontSize: 15, fontWeight: '700', flex: 1 },
  emergBadge: { backgroundColor: '#FEE2E2', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  emergText: { color: '#DC2626', fontSize: 10, fontWeight: '800' },
  cat: { fontSize: 12, marginTop: 2, marginBottom: 8 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pricePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  priceText: { fontSize: 12, fontWeight: '700' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { fontSize: 12, fontWeight: '600' },
});
