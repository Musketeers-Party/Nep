import { ApiCode, Endpoint, HttpMethod, HttpStatus } from '../types/api';
import { apiRequest, ApiError } from '../utils/api';
import { type Picture } from '../types/shared';
import { UsernamePattern, type Profile, type UsernameInput } from '../types/users';
import { picture } from './sharedService';

function username(value: string) {
  const normalized = value.trim().toLowerCase();
  if (!UsernamePattern.test(normalized))
    throw new ApiError(null, ApiCode.InvalidInput, 'Invalid username.');
  return normalized;
}

export class UsersApi {
  constructor(private readonly request = apiRequest) {}

  async usernameAvailable(value: string, signal?: AbortSignal) {
    const available = await this.request<boolean>(
      `${Endpoint.UsernameAvailability}?username=${encodeURIComponent(username(value))}`,
      { authenticated: false, signal }
    );
    if (typeof available !== 'boolean')
      throw new ApiError(HttpStatus.Ok, ApiCode.InvalidResponse, 'Expected username availability.');

    return available;
  }

  getMe() {
    return this.request<Profile>(Endpoint.Profile);
  }

  updateUsername(input: UsernameInput) {
    return this.request<Profile>(Endpoint.Profile, {
      method: HttpMethod.Patch,
      json: { username: username(input.username) },
    });
  }

  uploadAvatar(file: Picture) {
    return this.request<Profile>(Endpoint.Avatar, {
      method: HttpMethod.Post,
      body: picture('avatar', file),
    });
  }
}

export const usersApi = new UsersApi();
