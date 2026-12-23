import { useTranslation } from 'react-i18next';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { AmbientGlow, palette, typography } from '~/components/onboarding/UI';
import { unlockGem } from '~/store/gems';
import { useAppDispatch, useAppSelector } from '~/store/store';
import { ApiCode, HttpStatus } from '~/types/api';
import { ApiError } from '~/utils/api';
import {
  DEFAULT_POLICY,
  formatDistance,
  formatRemainingTime,
  haversineMeters,
  type HuntMessage,
  validateFix,
} from './geo';
import { getCategoryMeta } from './huntData';
import { trackUnlockResult } from './huntTelemetry';
import { useHuntLocation } from './useHuntLocation';

const HOLD_DURATION_MS = 1800;
const TICK_MS = 40;
const RING_SIZE = 104;
const STROKE_WIDTH = 5;
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function UnlockGemScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { fix, getFreshFix, refresh: refreshLocation } = useHuntLocation(true);

  const pins = useAppSelector((s) => s.nep.pins);
  const policy = useAppSelector((s) => s.nep.policy) ?? DEFAULT_POLICY;
  const pin = useMemo(() => pins.find((p) => p.id === id) ?? null, [id, pins]);

  const [holding, setHolding] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState<HuntMessage | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdStartRef = useRef<number>(0);
  const triggeredRef = useRef(false);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    };
  }, []);

  const userCoord = useMemo(
    () => (fix ? { latitude: fix.latitude, longitude: fix.longitude } : null),
    [fix]
  );

  const distanceM = pin && userCoord ? haversineMeters(userCoord, pin) : (pin?.distance_m ?? 0);
  const meta = getCategoryMeta(pin?.category ?? 'story');

  const performUnlock = useCallback(async () => {
    if (!pin) return;
    setUnlocking(true);
    setError(null);

    try {
      const freshFix = await getFreshFix();
      const check = validateFix(freshFix, policy);
      if (!check.ok) {
        setError(check);
        setHoldProgress(0);
        setUnlocking(false);
        return;
      }

      const freshDist = haversineMeters(freshFix, pin);
      if (freshDist > policy.unlock_radius_m) {
        setError({
          key: 'unlock.tooFar',
          values: {
            distance: formatDistance(freshDist),
            radius: policy.unlock_radius_m,
          },
        });
        setHoldProgress(0);
        setUnlocking(false);
        return;
      }

      await dispatch(unlockGem(pin.id, freshFix));
      trackUnlockResult(pin.id, 'unlocked');
      router.replace(`/hunt/unlocked/${pin.id}`);
    } catch (err) {
      setHoldProgress(0);
      if (err instanceof ApiError) {
        if (err.status === HttpStatus.NotFound) {
          trackUnlockResult(pin.id, 'expected_rejection');
          router.replace('/(drawer)/(tabs)');
          return;
        }
        if (err.code === ApiCode.NetworkError) {
          trackUnlockResult(pin.id, 'network_error');
          setError({ key: 'unlock.network' });
        } else if (err.status && err.status >= 500) {
          trackUnlockResult(pin.id, 'server_error');
          setError({ key: 'unlock.busy' });
        } else {
          trackUnlockResult(pin.id, 'expected_rejection');
          setError({ key: err.code === 'OUT_OF_RANGE' ? 'unlocked.approach' : 'unlock.failed' });
        }
      } else {
        setError({ key: 'location.help' });
      }
    } finally {
      setUnlocking(false);
    }
  }, [dispatch, getFreshFix, pin, policy, router]);

  const stopHold = useCallback(() => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHolding(false);
    if (!triggeredRef.current) {
      setHoldProgress(0);
    }
  }, []);

  const startHold = useCallback(() => {
    if (unlocking || !pin) return;
    setError(null);
    triggeredRef.current = false;
    setHolding(true);
    holdStartRef.current = Date.now();

    if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    holdTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - holdStartRef.current;
      const pct = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(pct);
      if (pct >= 1 && !triggeredRef.current) {
        triggeredRef.current = true;
        if (holdTimerRef.current) {
          clearInterval(holdTimerRef.current);
          holdTimerRef.current = null;
        }
        setHolding(false);
        void performUnlock();
      }
    }, TICK_MS);
  }, [performUnlock, pin, unlocking]);

  const pctInt = Math.round(holdProgress * 100);
  const strokeDashoffset = CIRCUMFERENCE * (1 - holdProgress);

  return (
    <SafeAreaView style={styles.safe}>
      <AmbientGlow color="#b8349d" secondaryColor="#5b3cc4" cy="42%" opacity={0.34} />

      {/* Header */}
      <View style={styles.header}>
        <Pressable
          accessibilityLabel={t('alerts.actions.close')}
          onPress={() => router.back()}
          style={styles.closeBtn}
          hitSlop={8}>
          <Ionicons name="close" size={20} color={palette.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('unlock.title')}</Text>
        <Pressable
          accessibilityLabel={t('radar.rescan')}
          onPress={refreshLocation}
          style={styles.closeBtn}
          hitSlop={8}>
          <Ionicons name="locate-outline" size={18} color={palette.cyan} />
        </Pressable>
      </View>

      {/* Distance Pill */}
      <View style={styles.distancePill}>
        <Ionicons name="radio-outline" size={14} color={palette.cyan} />
        <Text style={styles.distancePillText}>
          {t('unlock.distance', { distance: formatDistance(distanceM) })}
          {fix ? ` · GPS ±${Math.round(fix.accuracy_m)}m` : ''}
        </Text>
      </View>

      {/* Glowing Pin Hero */}
      <View style={styles.heroStage}>
        <Image
          source={require('~/assets/onboarding/pin.png')}
          style={styles.heroPin}
          resizeMode="contain"
        />
        <LinearGradient
          pointerEvents="none"
          colors={[
            'rgba(11,7,20,0.85)',
            'rgba(11,7,20,0)',
            'rgba(11,7,20,0)',
            'rgba(11,7,20,0.92)',
          ]}
          locations={[0, 0.2, 0.8, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* Copy */}
      <View style={styles.copyWrap}>
        <Text style={[typography.title, typography.center]}>{t('unlock.close')}</Text>
        <Text style={[typography.body, typography.center, styles.subtitle]}>
          {t('unlock.instructions')}
        </Text>
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle-outline" size={16} color={palette.gold} />
          <Text style={styles.errorText}>{t(error.key, error.values)}</Text>
        </View>
      )}

      {/* Hold-to-Unlock Circular Button */}
      <View style={styles.holdArea}>
        <Pressable
          onPressIn={startHold}
          onPressOut={stopHold}
          disabled={unlocking}
          accessibilityRole="button"
          accessibilityLabel={t('unlock.holdLabel')}
          style={styles.holdWrapper}>
          <Svg width={RING_SIZE} height={RING_SIZE} style={styles.ringSvg}>
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RADIUS}
              stroke="rgba(245, 76, 168, 0.22)"
              strokeWidth={STROKE_WIDTH}
              fill="none"
            />
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RADIUS}
              stroke={palette.pink}
              strokeWidth={STROKE_WIDTH}
              strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              rotation="-90"
              origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
              fill="none"
            />
          </Svg>

          <LinearGradient
            colors={[palette.pink, palette.purple]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.holdCircle}>
            {unlocking ? (
              <ActivityIndicator color={palette.text} />
            ) : (
              <Ionicons
                name={holding ? 'lock-open-outline' : 'lock-closed-outline'}
                size={28}
                color={palette.text}
              />
            )}
          </LinearGradient>
        </Pressable>

        <Text style={styles.holdStatus}>
          {unlocking
            ? t('unlock.checking')
            : holding
              ? t('unlock.holding', { percent: pctInt })
              : t('unlock.hold')}
        </Text>

        {pin && (
          <Text style={styles.footerMeta}>
            {meta.glyph} {t(meta.label)} · {formatRemainingTime(pin.expires_at)}
            {pin.seeded ? ` · ${t('common.official')}` : ''}
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.bg,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  closeBtn: {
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
  distancePill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: palette.panel,
    borderWidth: 1,
    borderColor: 'rgba(51, 209, 235, 0.35)',
  },
  distancePillText: {
    color: '#d9f7fc',
    fontSize: 12.5,
    fontWeight: '700',
  },
  heroStage: {
    height: 220,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroPin: {
    width: 240,
    height: 220,
  },
  copyWrap: {
    gap: 8,
    paddingHorizontal: 8,
  },
  subtitle: {
    maxWidth: 300,
    alignSelf: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(40, 28, 18, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(247, 202, 69, 0.4)',
  },
  errorText: {
    flex: 1,
    color: palette.gold,
    fontSize: 12.5,
    lineHeight: 18,
  },
  holdArea: {
    alignItems: 'center',
    gap: 10,
  },
  holdWrapper: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSvg: {
    position: 'absolute',
  },
  holdCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
  },
  holdStatus: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '800',
  },
  footerMeta: {
    color: palette.muted,
    fontSize: 12,
  },
});
