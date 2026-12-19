import type { Category } from './gems';

export interface Policy {
  unlock_radius_m: number;
  max_accuracy_m: number;
  max_fix_age_seconds: number;
  base_ttl_seconds: number;
  good_delta_seconds: number;
  trap_delta_seconds: number;
  expiry_cap_seconds: number;
  categories: Category[];
}
