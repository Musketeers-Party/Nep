import type { UUID, Timestamp } from './shared';

export const GemLimits = {
  maxLatitude: 90,
  maxLongitude: 180,
  maxMessageLength: 280,
  nearbyRadiusMeters: 5_000,
  nearbyFreshMs: 2 * 60_000,
  nearbyReuseMeters: 100,
} as const;

export type Category = 'scenery' | 'food' | 'story' | 'other';

export type Choice = 'good' | 'trap';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Fix extends Coordinates {
  accuracy_m: number;
  captured_at: Timestamp;
}

export interface Pin extends Coordinates {
  id: UUID;
  category: Category;
  hint: string;
  distance_m: number;
  expires_at: Timestamp;
  seeded: boolean;
}

export interface NearbySnapshot {
  center: Coordinates;
  pins: Pin[];
  savedAt: number;
}

export interface Unlocked extends Pin {
  message: string;
  rating?: Choice;
  has_image: boolean;
}

export interface CreateGem {
  request_id: UUID;
  fix: Fix;
  category: Category;
  message: string;
  expires_at?: Timestamp;
}

export interface CreatedGem extends Pin {
  request_id: UUID;
}

export interface RatingInput {
  choice: Choice;
}

export interface Rating {
  recorded: boolean;
  expires_at: Timestamp;
}

export interface ReportInput {
  reason: 'unsafe' | 'spam' | 'abuse' | 'other';
}

export interface ReportResult {
  recorded: boolean;
}
