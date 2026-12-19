import type { UUID } from './shared';
import type { PassStatus } from './passes';

export const UsernamePattern = /^[a-z0-9][a-z0-9_.-]{2,31}$/;

export interface Profile {
  id: UUID;
  anonymous: boolean;
  username?: string;
  email?: string;
  avatar_url?: string;
  pass?: PassStatus;
}

export interface UsernameInput {
  username: string;
}
