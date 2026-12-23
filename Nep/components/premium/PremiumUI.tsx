import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { type ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PassStatus } from '~/types/passes';

export type PlanId = 'monthly' | 'yearly';

// Display prices from the Figma design. Checkout does not send a plan yet (services/passService.ts).
export const PREMIUM_PLANS: {
  id: PlanId;
  price: number;
  period: string;
  discount?: number;
}[] = [
  { id: 'monthly', price: 39_000, period: 'premium.perMonth' },
  { id: 'yearly', price: 349_000, period: 'premium.perYear', discount: -0.25 },
];

export const PREMIUM_FEATURES: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  available: boolean;
}[] = [
  { icon: 'sparkles', label: 'premium.colors', available: false },
  { icon: 'infinite', label: 'premium.week', available: true },
  { icon: 'shield-checkmark-outline', label: 'premium.shield', available: false },
  { icon: 'mic-outline', label: 'premium.media', available: false },
];

export const premiumGradient = ['#f54ca8', '#ae52f3', '#6e6bff'] as const;

const BADGE_INK = '#3b2408';

export function usePassValidity(value?: string) {
  const { t, i18n } = useTranslation();
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return t('premium.onAccount');
  return t('premium.until', {
    date: date.toLocaleDateString(i18n.resolvedLanguage, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
  });
}

export function PremiumBadge() {
  return (
    <LinearGradient
      colors={['#ffd879', '#f5b041']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.badge}>
      <MaterialCommunityIcons name="crown-outline" size={13} color={BADGE_INK} />
      <Text style={styles.badgeText}>PREMIUM</Text>
    </LinearGradient>
  );
}

export function PremiumBanner({ pass, onPress }: { pass: PassStatus | null; onPress: () => void }) {
  const { t } = useTranslation();
  const validity = usePassValidity(pass?.pro_expires_at);
  const subtitle = pass?.plan === 'pro' ? validity : t('premium.banner');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Nép Premium. ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => [styles.bannerGlow, pressed && styles.pressed]}>
      <LinearGradient
        colors={premiumGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.banner}>
        <View style={styles.bannerIcon}>
          <MaterialCommunityIcons name="crown-outline" size={24} color="#ffffff" />
        </View>
        <View style={styles.bannerBody}>
          <Text style={styles.bannerTitle}>Nép Premium</Text>
          <Text style={styles.bannerText}>{subtitle}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#ffffff" />
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    color: BADGE_INK,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  bannerGlow: {
    borderRadius: 22,
    boxShadow: '0 8px 26px rgba(245, 76, 168, 0.32)',
  },
  pressed: { opacity: 0.85 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 92,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 22,
    overflow: 'hidden',
  },
  bannerIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerBody: {
    flex: 1,
    gap: 3,
  },
  bannerTitle: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
  },
  bannerText: {
    color: 'rgba(255, 255, 255, 0.88)',
    fontSize: 13.5,
    lineHeight: 19,
  },
});
