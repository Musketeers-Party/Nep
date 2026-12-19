import { ApiCode, Endpoint, HttpMethod, ResponseKind } from '../types/api';
import { apiRequest, ApiError } from '../utils/api';
import { TelemetryLimits, type TelemetryBatch } from '../types/telemetry';

export class TelemetryApi {
  constructor(private readonly request = apiRequest) {}

  sendTelemetry({ events }: TelemetryBatch) {
    const { minTelemetryEvents, maxTelemetryEvents } = TelemetryLimits;
    if (events.length < minTelemetryEvents || events.length > maxTelemetryEvents)
      throw new ApiError(
        null,
        ApiCode.InvalidInput,
        `Expected ${minTelemetryEvents}–${maxTelemetryEvents} events.`
      );

    return this.request<void>(Endpoint.Telemetry, {
      method: HttpMethod.Post,
      json: { events },
      responseType: ResponseKind.Empty,
    });
  }
}

export const telemetryApi = new TelemetryApi();
