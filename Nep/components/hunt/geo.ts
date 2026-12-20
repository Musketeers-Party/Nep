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

const COMPASS_LABELS_VI = [
  'Hướng Bắc',
  'Hướng Đông Bắc',
  'Hướng Đông',
  'Hướng Đông Nam',
  'Hướng Nam',
  'Hướng Tây Nam',
  'Hướng Tây',
  'Hướng Tây Bắc',
] as const;

export function compassDirectionVi(degrees: number): string {
  const normalized = ((degrees % 360) + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  return COMPASS_LABELS_VI[index];
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '—';
  if (meters < 1000) return `${Math.round(meters)}m`;
  const km = meters / 1000;
  return `${km.toFixed(1).replace('.', ',')}km`;
}

export function formatRemainingTime(expiresAt: string, now = Date.now()): string {
  const diffMs = Date.parse(expiresAt) - now;
  if (!Number.isFinite(diffMs) || diffMs <= 0) return 'Đã hết hạn';
  const totalMinutes = Math.floor(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? `Còn ${days} ngày ${remHours} giờ` : `Còn ${days} ngày`;
  }
  if (hours > 0) {
    return minutes > 0 ? `Còn ${hours} giờ ${minutes} phút` : `Còn ${hours} giờ`;
  }
  return `Còn ${Math.max(1, minutes)} phút`;
}

export function getDistanceBand(meters: number): 'lt100' | '100_199' | '200_299' | 'gte300' {
  if (meters < 100) return 'lt100';
  if (meters < 200) return '100_199';
  if (meters < 300) return '200_299';
  return 'gte300';
}

export function validateFix(
  fix: Fix | null,
  policy: Policy,
  now = Date.now()
): { ok: true } | { ok: false; reason: 'missing' | 'poor_accuracy' | 'stale'; message: string } {
  if (!fix) {
    return {
      ok: false,
      reason: 'missing',
      message: 'Chưa lấy được tín hiệu GPS hiện tại.',
    };
  }
  if (fix.accuracy_m > policy.max_accuracy_m) {
    return {
      ok: false,
      reason: 'poor_accuracy',
      message: `Sai số GPS hiện tại là ±${Math.round(fix.accuracy_m)}m (cần ≤ ${policy.max_accuracy_m}m). Hãy di chuyển ra nơi thoáng hơn.`,
    };
  }
  const ageSec = (now - Date.parse(fix.captured_at)) / 1000;
  if (!Number.isFinite(ageSec) || ageSec > policy.max_fix_age_seconds) {
    return {
      ok: false,
      reason: 'stale',
      message: 'Tín hiệu vị trí đã cũ. Hãy làm mới GPS trước khi mở khóa.',
    };
  }
  return { ok: true };
}
