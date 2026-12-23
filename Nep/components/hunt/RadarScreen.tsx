import { useTranslation } from 'react-i18next';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Line, RadialGradient, Stop } from 'react-native-svg';

import { Action, AmbientGlow, palette } from '~/components/onboarding/UI';
import { useAppSelector } from '~/store/store';
import type { Pin } from '~/types/gems';
import {
  bearingDegrees,
  compassDirection,
  DEFAULT_POLICY,
  formatDistance,
  haversineMeters,
} from './geo';
import { getCategoryMeta } from './huntData';
import { GemPickerModal } from './GemPickerModal';
import { EmptyHuntState, LocationErrorState } from './HuntStates';
import { useHuntLocation } from './useHuntLocation';

const RADAR_RADIUS_M = 100;
const RADAR_SIZE = 288;
const RADAR_CENTER = RADAR_SIZE / 2;

export function RadarScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { targetId } = useLocalSearchParams<{ targetId?: string }>();
  const {
    fix,
    heading,
    status: locStatus,
    errorMessage: locError,
    refresh,
  } = useHuntLocation(true);

  const pins = useAppSelector((s) => s.nep.pins);
  const policy = useAppSelector((s) => s.nep.policy) ?? DEFAULT_POLICY;
  const unlockedById = useAppSelector((s) => s.nep.unlockedById);

  const [selectedId, setSelectedId] = useState<string | null>(targetId ?? null);
  const [showPicker, setShowPicker] = useState(false);
  const [sweep] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(sweep, {
        toValue: 1,
        duration: 3200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [sweep]);

  const userCoord = useMemo(
    () => (fix ? { latitude: fix.latitude, longitude: fix.longitude } : null),
    [fix]
  );

  const livePins = useMemo(() => {
    return pins
      .map((pin) => ({
        ...pin,
        distance_m: userCoord ? haversineMeters(userCoord, pin) : pin.distance_m,
        bearing: userCoord ? bearingDegrees(userCoord, pin) : 0,
      }))
      .sort((a, b) => a.distance_m - b.distance_m);
  }, [pins, userCoord]);

  const radarPins = useMemo(
    () => livePins.filter((p) => p.distance_m <= RADAR_RADIUS_M),
    [livePins]
  );

  const unlockablePins = useMemo(
    () => livePins.filter((p) => p.distance_m <= policy.unlock_radius_m),
    [livePins, policy.unlock_radius_m]
  );

  const activePin = useMemo(() => {
    if (selectedId) {
      const match = livePins.find((p) => p.id === selectedId);
      if (match) return match;
    }
    return radarPins[0] ?? livePins[0] ?? null;
  }, [livePins, radarPins, selectedId]);

  if (locStatus === 'denied' || locStatus === 'services_disabled' || locStatus === 'error') {
    return <LocationErrorState message={locError} onRetry={refresh} />;
  }

  const unlockRadius = policy.unlock_radius_m;
  const distanceM = activePin ? activePin.distance_m : Infinity;
  const remainingToUnlock = Math.max(0, Math.ceil(distanceM - unlockRadius));
  const inUnlockRange = activePin !== null && distanceM <= unlockRadius;
  const progress = activePin
    ? Math.max(0.06, Math.min(1, 1 - Math.max(0, distanceM - unlockRadius) / RADAR_RADIUS_M))
    : 0;

  const spin = sweep.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  function openExternalDirections(pin: Pin) {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${pin.latitude},${pin.longitude}&travelmode=walking`;
    void Linking.openURL(url);
  }

  function handleOpenTarget(pin: Pin) {
    if (unlockedById[pin.id]) {
      router.push(`/hunt/unlocked/${pin.id}`);
    } else if (pin.distance_m <= unlockRadius) {
      router.push(`/hunt/unlock/${pin.id}`);
    } else {
      router.push(`/hunt/locked/${pin.id}`);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <AmbientGlow color="#a83696" secondaryColor="#4f2888" cy="48%" opacity={0.28} />

      {/* Header */}
      <View style={styles.header}>
        <Pressable
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
          style={styles.headerBtn}
          hitSlop={8}>
          <Ionicons name="chevron-back" size={20} color={palette.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('radar.title')}</Text>
        <Pressable
          accessibilityLabel={t('radar.rescan')}
          onPress={refresh}
          style={styles.headerBtn}
          hitSlop={8}>
          <Ionicons name="refresh-outline" size={18} color={palette.text} />
        </Pressable>
      </View>

      {radarPins.length === 0 && !activePin ? (
        <View style={styles.emptyWrap}>
          <EmptyHuntState
            title={t('empty.quiet')}
            body={t('empty.radar')}
            primaryLabel={t('common.map')}
            onPrimary={() => router.back()}
            secondaryLabel={t('radar.rescan')}
            onSecondary={refresh}
          />
        </View>
      ) : (
        <View style={styles.body}>
          {/* Top Nearest Gem Card */}
          {activePin && (
            <Pressable onPress={() => handleOpenTarget(activePin)} style={styles.nearestCard}>
              <View style={styles.nearestInfo}>
                <Text style={styles.nearestEyebrow}>
                  {selectedId ? t('radar.tracking') : t('radar.nearest')}
                </Text>
                <View style={styles.distRow}>
                  <Text style={styles.distValue}>{Math.round(activePin.distance_m)}</Text>
                  <Text style={styles.distUnit}>m</Text>
                </View>
                <Text numberOfLines={2} style={styles.directionHint}>
                  {compassDirection(activePin.bearing)}
                  {activePin.hint ? ` · ${activePin.hint}` : ''}
                </Text>
              </View>

              <Pressable
                onPress={() => openExternalDirections(activePin)}
                style={styles.dirButton}
                accessibilityLabel={t('radar.maps')}>
                <LinearGradient
                  colors={['rgba(245, 76, 168, 0.25)', 'rgba(155, 107, 255, 0.25)']}
                  style={StyleSheet.absoluteFill}
                />
                <Ionicons name="navigate" size={20} color={palette.pinkText} />
              </Pressable>
            </Pressable>
          )}

          {/* Concentric Radar Visualization (100m, 50m, 20m) */}
          <View style={styles.radarStage}>
            <Svg width={RADAR_SIZE} height={RADAR_SIZE}>
              <Defs>
                <RadialGradient id="radarBg" cx="50%" cy="50%" rx="50%" ry="50%">
                  <Stop offset="0%" stopColor={palette.pink} stopOpacity={0.18} />
                  <Stop offset="60%" stopColor={palette.purple} stopOpacity={0.07} />
                  <Stop offset="100%" stopColor={palette.bg} stopOpacity={0} />
                </RadialGradient>
              </Defs>

              <Circle cx={RADAR_CENTER} cy={RADAR_CENTER} r={136} fill="url(#radarBg)" />
              <Circle
                cx={RADAR_CENTER}
                cy={RADAR_CENTER}
                r={136}
                stroke="rgba(245, 76, 168, 0.22)"
                strokeWidth={1}
              />
              <Circle
                cx={RADAR_CENTER}
                cy={RADAR_CENTER}
                r={82}
                stroke="rgba(245, 76, 168, 0.26)"
                strokeWidth={1}
              />
              <Circle
                cx={RADAR_CENTER}
                cy={RADAR_CENTER}
                r={36}
                stroke={inUnlockRange ? palette.cyan : 'rgba(245, 76, 168, 0.55)'}
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />
              <Line
                x1={RADAR_CENTER}
                y1={8}
                x2={RADAR_CENTER}
                y2={RADAR_SIZE - 8}
                stroke="rgba(155, 107, 255, 0.14)"
                strokeWidth={1}
              />
              <Line
                x1={8}
                y1={RADAR_CENTER}
                x2={RADAR_SIZE - 8}
                y2={RADAR_CENTER}
                stroke="rgba(155, 107, 255, 0.14)"
                strokeWidth={1}
              />
            </Svg>

            {/* Ring distance labels */}
            <Text style={[styles.ringLabel, { top: 8 }]}>100m</Text>
            <Text style={[styles.ringLabel, { top: 62 }]}>50m</Text>
            <Text style={[styles.ringLabel, { top: 108, color: palette.pinkText }]}>
              {unlockRadius}m
            </Text>

            {/* Animated Sweep Line */}
            <Animated.View
              pointerEvents="none"
              style={[styles.sweepContainer, { transform: [{ rotate: spin }] }]}>
              <LinearGradient
                colors={['rgba(245, 76, 168, 0.45)', 'rgba(245, 76, 168, 0)']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={styles.sweepBeam}
              />
            </Animated.View>

            {/* Center User Dot */}
            <View style={styles.userCenter}>
              <View style={styles.userCenterInner} />
            </View>

            {/* Plotted Gems */}
            {(radarPins.length > 0 ? radarPins : activePin ? [activePin] : []).map((pin) => {
              const clampedDist = Math.min(pin.distance_m, RADAR_RADIUS_M);
              const r = (clampedDist / RADAR_RADIUS_M) * 130;
              const relativeDeg = heading !== null ? pin.bearing - heading : pin.bearing;
              const rad = ((relativeDeg - 90) * Math.PI) / 180;
              const x = RADAR_CENTER + Math.cos(rad) * r;
              const y = RADAR_CENTER + Math.sin(rad) * r;
              const meta = getCategoryMeta(pin.category);
              const isSelected = activePin?.id === pin.id;

              return (
                <Pressable
                  key={pin.id}
                  onPress={() => setSelectedId(pin.id)}
                  style={[
                    styles.blip,
                    {
                      left: x - 16,
                      top: y - 16,
                      borderColor: isSelected ? palette.text : meta.color,
                      backgroundColor: isSelected ? meta.color : 'rgba(18, 12, 34, 0.92)',
                    },
                  ]}>
                  <Text style={styles.blipText}>
                    {pin.category === 'story' ? 'T' : formatDistance(pin.distance_m)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Bottom Status Card */}
          <View style={styles.bottomCard}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>
                {t(inUnlockRange ? 'radar.inside' : 'radar.outside', { radius: unlockRadius })}
              </Text>
              <Text style={[styles.progressMeta, inUnlockRange && { color: palette.cyan }]}>
                {inUnlockRange
                  ? t('radar.ready')
                  : t('radar.remaining', { distance: remainingToUnlock })}
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <LinearGradient
                colors={
                  inUnlockRange ? [palette.cyan, palette.purple] : [palette.pink, palette.purple]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]}
              />
            </View>

            <View style={styles.legendRow}>
              <Text style={styles.legendText}>
                • {t('radar.count', { count: radarPins.length, radius: RADAR_RADIUS_M })}
              </Text>
              {fix && (
                <Text
                  style={[
                    styles.legendText,
                    fix.accuracy_m > policy.max_accuracy_m && { color: palette.gold },
                  ]}>
                  GPS ±{Math.round(fix.accuracy_m)}m
                </Text>
              )}
            </View>

            {inUnlockRange && activePin ? (
              <Action
                title={
                  unlockablePins.length >= 2
                    ? t('radar.unlockMany', { count: unlockablePins.length })
                    : t('common.unlock')
                }
                icon="lock-open-outline"
                onPress={() => {
                  if (unlockablePins.length >= 2) {
                    setShowPicker(true);
                  } else {
                    handleOpenTarget(activePin);
                  }
                }}
              />
            ) : (
              <Pressable onPress={() => router.back()} style={styles.backMapBtn}>
                <Ionicons name="map-outline" size={17} color={palette.text} />
                <Text style={styles.backMapText}>{t('common.map')}</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}

      <GemPickerModal
        visible={showPicker && unlockablePins.length >= 2}
        pins={unlockablePins}
        unlockedById={unlockedById}
        unlockRadiusM={unlockRadius}
        onClose={() => setShowPicker(false)}
        onSelect={(pin) => {
          setShowPicker(false);
          handleOpenTarget(pin);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 10,
  },
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: palette.text,
    fontSize: 17,
    fontWeight: '800',
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  body: {
    flex: 1,
    paddingHorizontal: 18,
    justifyContent: 'space-between',
    paddingBottom: 18,
  },
  nearestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 16,
    borderRadius: 22,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
  },
  nearestInfo: {
    flex: 1,
    gap: 3,
  },
  nearestEyebrow: {
    color: palette.pinkText,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  distRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  distValue: {
    color: palette.text,
    fontSize: 34,
    fontWeight: '900',
    lineHeight: 38,
  },
  distUnit: {
    color: palette.muted,
    fontSize: 16,
    fontWeight: '700',
  },
  directionHint: {
    color: palette.muted,
    fontSize: 12.5,
    lineHeight: 18,
  },
  dirButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(245, 76, 168, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarStage: {
    width: RADAR_SIZE,
    height: RADAR_SIZE,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringLabel: {
    position: 'absolute',
    color: palette.subtle,
    fontSize: 10,
    fontWeight: '700',
  },
  sweepContainer: {
    position: 'absolute',
    width: RADAR_SIZE,
    height: RADAR_SIZE,
    alignItems: 'center',
  },
  sweepBeam: {
    width: 3,
    height: RADAR_CENTER,
    borderRadius: 2,
  },
  userCenter: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(51, 209, 235, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userCenterInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: palette.cyan,
    borderWidth: 2,
    borderColor: palette.text,
  },
  blip: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blipText: {
    color: palette.text,
    fontSize: 10.5,
    fontWeight: '800',
  },
  bottomCard: {
    borderRadius: 22,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 16,
    gap: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressTitle: {
    color: palette.text,
    fontSize: 13.5,
    fontWeight: '700',
  },
  progressMeta: {
    color: palette.pinkText,
    fontSize: 13,
    fontWeight: '800',
  },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: '#251c3d',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legendText: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  backMapBtn: {
    height: 46,
    borderRadius: 15,
    backgroundColor: palette.panelElevated,
    borderWidth: 1,
    borderColor: palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  backMapText: {
    color: palette.text,
    fontSize: 14.5,
    fontWeight: '700',
  },
});
