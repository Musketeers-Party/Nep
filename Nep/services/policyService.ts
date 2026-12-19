import { Endpoint } from '../types/api';
import { apiRequest } from '../utils/api';
import { type Policy } from '../types/policy';

export class PolicyApi {
  constructor(private readonly request = apiRequest) {}

  getPolicy() {
    return this.request<Policy>(Endpoint.Policy, { authenticated: false });
  }
}

export const policyApi = new PolicyApi();
