import { ApiCode } from '../types/api';
import { ApiError } from '../utils/api';
import { NilUuid, UuidPattern, type UUID, type Picture } from '../types/shared';

export function uuid(value: UUID) {
  if (!UuidPattern.test(value) || value === NilUuid) {
    throw new ApiError(null, ApiCode.InvalidInput, 'A nonzero UUID is required.');
  }

  return value;
}

export function picture(field: 'avatar' | 'image', file: Picture) {
  const body = new FormData();
  // React Native accepts a URI descriptor where DOM typings require a Blob.
  body.append(field, file as unknown as Blob);
  return body;
}
