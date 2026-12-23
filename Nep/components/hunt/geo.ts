import i18n, { t } from 'i18next';

import type { Coordinates, Fix } from '~/types/gems';
import type { Policy } from '~/types/policy';

export const DEFAULT_POLICY: Policy = {
  unlock_radius_m: 20,
  max_accuracy_m: 15,
  max_fix_age_seconds: 30,
  base_ttl_seconds: 86_400,
  good_delta_seconds: 7_200,
  trap_delta_seconds: -14_400,
  expiry_cap_seconds: 30 * 86_400,
  categories: ['scenery', 'food', 'story', 'other'],
};

const EARTH_RADIUS_M = 6_371_000;

export function haversineMeters(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function bearingDegrees(from: Coordinates, to: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const lat1 = toRad(from.latitude);
  const lat2 = toRad(to.latitude);
  const dLon = toRad(to.longitude - from.longitude);

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);

  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

const COMPASS_LABELS = [
  'compass.north',
  'compass.northeast',
  'compass.east',
  'compass.southeast',
  'compass.south',
  'compass.southwest',
  'compass.west',
  'compass.northwest',
] as const;

export function compassDirection(degrees: number): string {
  const normalized = ((degrees % 360) + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  return t(COMPASS_LABELS[index]);
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '—';
  if (meters < 1000) return `${Math.round(meters)}m`;
  const km = (meters / 1000).toLocaleString(i18n.resolvedLanguage, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return `${km}km`;
}

export function formatRemainingTime(expiresAt: string, now = Date.now()): string {
  const diffMs = Date.parse(expiresAt) - now;
  if (!Number.isFinite(diffMs) || diffMs <= 0) return t('time.expired');
  const totalMinutes = Math.max(1, Math.floor(diffMs / 60_000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const parts = [];
  if (days) parts.push(t('time.days', { count: days }));
  if (hours) parts.push(t('time.hours', { count: hours }));
  if (!days && minutes) parts.push(t('time.minutes', { count: minutes }));
  return t('time.remaining', { duration: parts.join(' ') });
}

export function getDistanceBand(meters: number): 'lt100' | '100_199' | '200_299' | 'gte300' {
  if (meters < 100) return 'lt100';
  if (meters < 200) return '100_199';
  if (meters < 300) return '200_299';
  return 'gte300';
}

export type HuntMessage = { key: string; values?: Record<string, number | string> };

export function validateFix(
  fix: Fix | null,
  policy: Policy,
  now = Date.now()
): { ok: true } | ({ ok: false; reason: 'missing' | 'poor_accuracy' | 'stale' } & HuntMessage) {
  if (!fix) {
    return {
      ok: false,
      reason: 'missing',
      key: 'location.missing',
    };
  }
  if (fix.accuracy_m > policy.max_accuracy_m) {
    return {
      ok: false,
      reason: 'poor_accuracy',
      key: 'location.poorAccuracy',
      values: {
        accuracy: Math.round(fix.accuracy_m),
        max: policy.max_accuracy_m,
      },
    };
  }
  const ageSec = (now - Date.parse(fix.captured_at)) / 1000;
  if (!Number.isFinite(ageSec) || ageSec > policy.max_fix_age_seconds) {
    return {
      ok: false,
      reason: 'stale',
      key: 'location.stale',
    };
  }
  return { ok: true };
}
