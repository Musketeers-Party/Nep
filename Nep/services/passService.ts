import { ApiCode, Endpoint, HttpMethod } from '../types/api';
import { apiRequest, ApiError } from '../utils/api';
import { type UUID } from '../types/shared';
import { type PassStatus } from '../types/passes';
import { uuid } from './sharedService';

export class PassesApi {
  constructor(private readonly request = apiRequest) {}

  getPass() {
    return this.request<PassStatus>(Endpoint.Pass);
  }

  checkout(key: UUID) {
    if (process.env.EXPO_PUBLIC_NEP_ENV !== 'qa')
      throw new ApiError(null, ApiCode.Forbidden, 'Checkout is QA only.');

    return this.request<PassStatus>(Endpoint.Checkout, {
      method: HttpMethod.Post,
      headers: { 'Idempotency-Key': uuid(key) },
    });
  }
}

export const passesApi = new PassesApi();
