export enum HttpStatus {
  Ok = 200,
  NoContent = 204,
  Unauthorized = 401,
  Forbidden = 403,
  NotFound = 404,
  TooManyRequests = 429,
  InternalServerError = 500,
}

export enum HttpMethod {
  Post = 'POST',
  Put = 'PUT',
  Patch = 'PATCH',
}

export enum ResponseKind {
  Json = 'json',
  Image = 'image',
  Empty = 'empty',
}

export enum ApiCode {
  Success = 'SUCCESS',
  NetworkError = 'NETWORK_ERROR',
  HttpError = 'HTTP_ERROR',
  ConfigError = 'CONFIG_ERROR',
  Unauthorized = 'UNAUTHORIZED',
  Forbidden = 'FORBIDDEN',
  InvalidResponse = 'INVALID_RESPONSE',
  InvalidInput = 'INVALID_INPUT',
  InProgress = 'IN_PROGRESS',
  Cancelled = 'CANCELLED',
  DailyGemLimit = 'DAILY_GEM_LIMIT',
  ProPassRequired = 'PRO_PASS_REQUIRED',
  NotUnlocked = 'NOT_UNLOCKED',
}

export enum Endpoint {
  Health = '/healthz',
  Policy = '/v1/policy',
  UsernameAvailability = '/v1/users/username-availability',
  Profile = '/v1/users/me',
  Avatar = '/v1/users/me/avatar',
  Pass = '/v1/pass',
  Checkout = '/v1/pass/checkout',
  Nearby = '/v1/gems/nearby',
  Gems = '/v1/gems',
  Telemetry = '/v1/telemetry',
}

export type ApiPath =
  | Endpoint
  | `${Endpoint.UsernameAvailability}?username=${string}`
  | `${Endpoint.Gems}/${string}/${'unlock' | 'image' | 'rating' | 'reports'}`;

export interface ApiFailure {
  status: number | null;
  code: string;
  messages: string;
  retryAfterSeconds?: number;
}
