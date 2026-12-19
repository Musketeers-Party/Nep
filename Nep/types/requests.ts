import type { ApiFailure } from './api';
import type { UUID } from './shared';

export enum RequestStatus {
  Loading = 'loading',
  Succeeded = 'succeeded',
  Failed = 'failed',
}

export enum Operation {
  Policy = 'policy',
  Profile = 'profile',
  Username = 'username',
  Avatar = 'avatar',
  Pass = 'pass',
  Checkout = 'checkout',
  Nearby = 'nearby',
  Create = 'create',
}

export type RequestKey = Operation | `${'unlock' | 'upload' | 'rate' | 'report'}:${UUID}`;

export interface RequestState {
  id: string;
  status: RequestStatus;
  error?: ApiFailure;
}
