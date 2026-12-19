import type { Timestamp } from './shared';

export interface PassStatus {
  plan: 'free' | 'pro';
  can_upload_picture: boolean;
  daily_gem_limit: number | null;
  gems_posted_today: number;
  resets_at: Timestamp;
  pro_expires_at?: Timestamp;
}
