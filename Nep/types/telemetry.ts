import type { UUID, Timestamp } from "./shared";
import type { Choice } from "./gems";

export const TelemetryLimits = {
  minTelemetryEvents: 1,
  maxTelemetryEvents: 20,
} as const;

interface EventBase {
  event_id: UUID;
  occurred_at: Timestamp;
  app_release: string;
}

type Failure =
  | "expected_rejection"
  | "network_error"
  | "timeout"
  | "server_error";

export type TelemetryEvent = EventBase &
  (
    | {
        name: "hunt_started.v1";
        hunt_id: UUID;
        distance_band: "lt100" | "100_199" | "200_299" | "gte300";
      }
    | { name: "unlock_result.v1"; hunt_id: UUID; outcome: "unlocked" | Failure }
    | { name: "post_result.v1"; action_id: UUID; outcome: "created" | Failure }
    | { name: "app_opened.v1"; install_id: UUID }
    | { name: "location_permission_result.v1"; outcome: "granted" | "denied" }
    | { name: "vote_recorded.v1"; outcome: Choice }
    | { name: "report_recorded.v1" }
  );

export interface TelemetryBatch {
  events: TelemetryEvent[];
}
