import { metrics } from '@sentry/react-native';
import Constants from 'expo-constants';
import { uuidv7 } from 'uuidv7';

import { telemetryApi } from '~/services';
import type { Choice } from '~/types/gems';
import type { TelemetryEvent } from '~/types/telemetry';
import type { Timestamp, UUID } from '~/types/shared';

const appRelease = Constants.expoConfig?.version ?? '1.0.0';

function emit(event: TelemetryEvent) {
  void telemetryApi.sendTelemetry({ events: [event] }).catch(() => undefined);
  if (event.name === 'unlock_result.v1' || event.name === 'post_result.v1') {
    const action = event.name === 'unlock_result.v1' ? 'unlock' : 'post';
    metrics.count('nep.gem.attempt', 1, { attributes: { action, outcome: event.outcome } });
  }
}

function base() {
  return {
    event_id: uuidv7() as UUID,
    occurred_at: new Date().toISOString() as Timestamp,
    app_release: appRelease,
  };
}

export function trackHuntStarted(
  huntId: UUID,
  distanceBand: 'lt100' | '100_199' | '200_299' | 'gte300'
) {
  emit({
    ...base(),
    name: 'hunt_started.v1',
    hunt_id: huntId,
    distance_band: distanceBand,
  });
}

export function trackUnlockResult(
  huntId: UUID,
  outcome: 'unlocked' | 'expected_rejection' | 'network_error' | 'timeout' | 'server_error'
) {
  emit({
    ...base(),
    name: 'unlock_result.v1',
    hunt_id: huntId,
    outcome,
  });
}

export function trackVoteRecorded(outcome: Choice) {
  emit({
    ...base(),
    name: 'vote_recorded.v1',
    outcome,
  });
}

export function trackReportRecorded() {
  emit({
    ...base(),
    name: 'report_recorded.v1',
  });
}

export function trackPostResult(
  actionId: UUID,
  outcome: 'created' | 'expected_rejection' | 'network_error' | 'timeout' | 'server_error'
) {
  emit({
    ...base(),
    name: 'post_result.v1',
    action_id: actionId,
    outcome,
  });
}
