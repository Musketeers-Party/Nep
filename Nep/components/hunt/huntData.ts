import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

import type { Category, Coordinates, Pin } from '~/types/gems';
import { palette } from '~/components/onboarding/UI';
import { haversineMeters } from './geo';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export interface CategoryMeta {
  label: string;
  shortLabel: string;
  glyph: string;
  icon: IoniconName;
  color: string;
  bg: string;
  border: string;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  story: {
    label: 'Lời nhắn',
    shortLabel: 'Chữ',
    glyph: 'T',
    icon: 'chatbubble-ellipses-outline',
    color: palette.pink,
    bg: 'rgba(245, 76, 168, 0.16)',
    border: 'rgba(245, 76, 168, 0.45)',
  },
  scenery: {
    label: 'Cảnh đẹp',
    shortLabel: 'Cảnh đẹp',
    glyph: '✦',
    icon: 'sparkles-outline',
    color: palette.cyan,
    bg: 'rgba(51, 209, 235, 0.16)',
    border: 'rgba(51, 209, 235, 0.45)',
  },
  food: {
    label: 'Ẩm thực',
    shortLabel: 'Ẩm thực',
    glyph: '☕',
    icon: 'cafe-outline',
    color: palette.gold,
    bg: 'rgba(247, 202, 69, 0.16)',
    border: 'rgba(247, 202, 69, 0.45)',
  },
  other: {
    label: 'Khác',
    shortLabel: 'Khác',
    glyph: '◈',
    icon: 'radio-outline',
    color: palette.purple,
    bg: 'rgba(155, 107, 255, 0.16)',
    border: 'rgba(155, 107, 255, 0.45)',
  },
};

export function getCategoryMeta(category: string): CategoryMeta {
  if (category in CATEGORY_META) {
    return CATEGORY_META[category as Category];
  }
  return CATEGORY_META.other;
}

export interface HotZone {
  id: string;
  name: string;
  district: string;
  center: Coordinates;
  pins: Pin[];
  distanceM: number;
  seededCount: number;
  isFeatured?: boolean;
}

export function buildHotZones(pins: Pin[], userCenter: Coordinates): HotZone[] {
  if (!pins.length) return [];

  const sorted = [...pins].sort((a, b) => a.distance_m - b.distance_m);
  const visited = new Set<string>();
  const zones: HotZone[] = [];

  for (const seed of sorted) {
    if (visited.has(seed.id)) continue;
    const cluster = sorted.filter(
      (candidate) => !visited.has(candidate.id) && haversineMeters(seed, candidate) <= 350
    );
    for (const item of cluster) visited.add(item.id);

    const avgLat = cluster.reduce((sum, p) => sum + p.latitude, 0) / cluster.length;
    const avgLon = cluster.reduce((sum, p) => sum + p.longitude, 0) / cluster.length;
    const center = { latitude: avgLat, longitude: avgLon };
    const distanceM = haversineMeters(userCenter, center);
    const seededCount = cluster.filter((p) => p.seeded).length;
    const primaryHint = cluster[0]?.hint?.trim();

    zones.push({
      id: seed.id,
      name: primaryHint || 'Khu vực gần bạn',
      district: seededCount > 0 ? 'Khu vực đề xuất' : 'Quanh đây',
      center,
      pins: cluster,
      distanceM,
      seededCount,
      isFeatured: cluster.length >= 2 || seededCount > 0,
    });
  }

  return zones.sort((a, b) => a.distanceM - b.distanceM);
}
