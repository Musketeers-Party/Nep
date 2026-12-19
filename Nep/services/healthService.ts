import { Endpoint } from '../types/api';
import { apiRequest } from '../utils/api';
import { type Health } from '../types/health';

export class HealthApi {
  constructor(private readonly request = apiRequest) {}

  health() {
    return this.request<Health>(Endpoint.Health, { authenticated: false });
  }
}

export const healthApi = new HealthApi();
