import { useTranslation } from 'react-i18next';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Action, palette } from '~/components/onboarding/UI';
import { useAppSelector } from '~/store/store';
import {
  DEFAULT_POLICY,
  formatDistance,
  formatRemainingTime,
  getDistanceBand,
  haversineMeters,
} from './geo';
import { getCategoryMeta } from './huntData';
import { trackHuntStarted } from './huntTelemetry';
import { NeonMapCanvas } from './NeonMapCanvas';
import { useHuntLocation } from './useHuntLocation';

export function LockedGemScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { fix } = useHuntLocation(true);

  const pins = useAppSelector((s) => s.nep.pins);
  const policy = useAppSelector((s) => s.nep.policy) ?? DEFAULT_POLICY;
  const pin = useMemo(() => pins.find((p) => p.id === id) ?? null, [id, pins]);

  const userCoord = useMemo(
    () => (fix ? { latitude: fix.latitude, longitude: fix.longitude } : null),
    [fix]
  );

  if (!pin) {
    return (
      <SafeAreaView style={styles.emptySafe}>
        <Ionicons name="alert-circle-outline" size={36} color={palette.pink} />
        <Text style={styles.emptyTitle}>{t('locked.unavailable')}</Text>
        <Text style={styles.emptySub}>{t('locked.expired')}</Text>
        <View style={styles.emptyBtn}>
          <Action title={t('common.map')} onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const meta = getCategoryMeta(pin.category);
  const distanceM = userCoord ? haversineMeters(userCoord, pin) : pin.distance_m;
  const inRange = distanceM <= policy.unlock_radius_m;
  const progress = Math.max(0.08, Math.min(1, policy.unlock_radius_m / Math.max(distanceM, 1)));

  const midCenter = userCoord
    ? {
        latitude: (userCoord.latitude + pin.latitude) / 2,
        longitude: (userCoord.longitude + pin.longitude) / 2,
      }
    : { latitude: pin.latitude, longitude: pin.longitude };

  return (
    <View style={styles.root}>
      {/* Top Mini Map */}
      <View style={styles.mapContainer}>
        <NeonMapCanvas
          userLocation={userCoord}
          viewCenter={midCenter}
          pins={[pin]}
          selectedPinId={pin.id}
          interactive={false}
          showRouteLine
          metersPerScreenWidth={Math.max(220, distanceM * 2.4)}
        />
        <SafeAreaView edges={['top']} style={styles.mapTopBar}>
          <Pressable
            accessibilityLabel={t('alerts.actions.close')}
            onPress={() => router.back()}
            style={styles.closeBtn}
            hitSlop={8}>
            <Ionicons name="close" size={20} color={palette.text} />
          </Pressable>
        </SafeAreaView>
      </View>

      {/* Bottom Sheet (Figma Screen 7) */}
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <View style={styles.sheetHeader}>
          <View style={[styles.lockBadge, { backgroundColor: meta.bg, borderColor: meta.border }]}>
            <Ionicons name="lock-closed" size={18} color={meta.color} />
          </View>
          <View style={styles.sheetTitles}>
            <Text style={styles.sheetTitle}>{t('locked.title')}</Text>
            <Text style={styles.sheetSub}>
              {t(meta.label)} · {formatRemainingTime(pin.expires_at)}
              {pin.seeded ? ` · ${t('common.official')}` : ''}
            </Text>
          </View>
        </View>

        {/* Redacted preview box */}
        <View style={styles.redactedBox}>
          <Text style={styles.redactedText} numberOfLines={3}>
            ████████ ████ ███████ ████ ███ █████████ █████ ██████ ████████ ██████ █████
          </Text>
          <View style={styles.redactedOverlay}>
            <Ionicons name="eye-off-outline" size={15} color={palette.muted} />
            <Text style={styles.redactedLabel}>{t('locked.preview')}</Text>
          </View>
        </View>

        {/* Distance bar */}
        <View style={styles.distanceCard}>
          <View style={styles.distanceHeader}>
            <Text style={styles.distanceLabel}>{t('locked.distance')}</Text>
            <Text style={styles.distanceValue}>{formatDistance(distanceM)}</Text>
          </View>
          <View style={styles.progressTrack}>
            <LinearGradient
              colors={[palette.pink, palette.purple]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]}
            />
          </View>
          <View style={styles.ruleRow}>
            <Text style={styles.ruleNote}>{t('locked.rule')}</Text>
            <Text style={styles.ruleTarget}>
              {t('locked.target', { radius: policy.unlock_radius_m })}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          {inRange ? (
            <Action
              title={t('common.unlock')}
              icon="lock-open-outline"
              onPress={() => router.replace(`/hunt/unlock/${pin.id}`)}
            />
          ) : (
            <View style={styles.mapsBannerWrap}>
              <View style={styles.mapsBannerInfo}>
                <View style={styles.mapsIconBadge}>
                  <Ionicons name="walk-outline" size={18} color={palette.cyan} />
                </View>
                <View style={styles.mapsBannerTexts}>
                  <Text style={styles.mapsBannerTitle}>{t('locked.googleMaps')}</Text>
                  <Text style={styles.mapsBannerSub}>{t('locked.googleMapsBanner')}</Text>
                </View>
              </View>
              <Action
                title={t('locked.googleMaps')}
                icon="navigate-outline"
                onPress={() => {
                  trackHuntStarted(pin.id, getDistanceBand(distanceM));
                  const url = `https://www.google.com/maps/dir/?api=1&destination=${pin.latitude},${pin.longitude}&travelmode=walking`;
                  void Linking.openURL(url);
                }}
              />
            </View>
          )}
          <Action title={t('common.later')} kind="link" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  emptySafe: {
    flex: 1,
    backgroundColor: palette.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyTitle: {
    color: palette.text,
    fontSize: 19,
    fontWeight: '800',
  },
  emptySub: {
    color: palette.muted,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyBtn: {
    width: '100%',
  },
  mapContainer: {
    flex: 1,
  },
  mapTopBar: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    paddingTop: 8,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(18, 13, 33, 0.9)',
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    backgroundColor: '#130d22',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
    gap: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  lockBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitles: {
    flex: 1,
    gap: 2,
  },
  sheetTitle: {
    color: palette.text,
    fontSize: 18,
    fontWeight: '800',
  },
  sheetSub: {
    color: palette.muted,
    fontSize: 12.5,
  },
  redactedBox: {
    borderRadius: 16,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 16,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  redactedText: {
    color: 'rgba(159, 147, 182, 0.16)',
    fontSize: 14,
    lineHeight: 22,
  },
  redactedOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(14, 10, 26, 0.68)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  redactedLabel: {
    color: '#d8cde8',
    fontSize: 13,
    fontWeight: '700',
  },
  distanceCard: {
    borderRadius: 16,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 14,
    gap: 8,
  },
  distanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  distanceLabel: {
    color: palette.muted,
    fontSize: 13,
  },
  distanceValue: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '800',
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: '#251c3d',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  ruleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ruleNote: {
    color: palette.subtle,
    fontSize: 11.5,
  },
  ruleTarget: {
    color: palette.pinkText,
    fontSize: 11.5,
    fontWeight: '700',
  },
  actions: {
    gap: 4,
  },
  mapsBannerWrap: {
    gap: 10,
    borderRadius: 18,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: 'rgba(51, 209, 235, 0.35)',
    padding: 12,
  },
  mapsBannerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mapsIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(51, 209, 235, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(51, 209, 235, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapsBannerTexts: {
    flex: 1,
    gap: 2,
  },
  mapsBannerTitle: {
    color: palette.text,
    fontSize: 13.5,
    fontWeight: '800',
  },
  mapsBannerSub: {
    color: palette.muted,
    fontSize: 11.5,
  },
});
