# Pilot telemetry — Gin, InfluxDB and Grafana

Android APK → `POST /v1/telemetry` on Gin → InfluxDB 2.x → Grafana (Flux). InfluxDB is the server-side store. IndexedDB is browser-local and cannot be the shared data source for Gin and Grafana. This replaces the planned Sentry integration; PostgreSQL stays the Gem database.

| Task | Owner | Acceptance |
|---|---|---|
| [B5 — Collector and InfluxDB](https://github.com/Musketeers-Party/Nep/issues/43) | `@IamPierrot` | Publish JSON contract; deploy authenticated batch ingestion. Replay counts once. Verify bad input and a store outage do not affect Gem routes. Supply Grafana a separate read-only connection. |
| [E2 — Mobile adapter](https://github.com/Musketeers-Party/Nep/issues/40) | `@A-72` | Implement consent, event transport and a bounded AsyncStorage retry queue. Work with A3/A4 on permission and hunt events, and C2/C3 on posts, votes and reports. Verify events from a signed APK. |
| [E5 — Grafana dashboard](https://github.com/Musketeers-Party/Nep/issues/44) | `@A-72` | Version dashboard config and show counts, denominators and release/window filters for the metrics below. Verify against a fixture and exclude QA from pilot evidence. Depends on B5/E2. |
| D5 — Pilot evidence | `@imumex` | Compare prompted and voluntary behavior. Pair an anonymized dashboard export with post-read usefulness and safety observations. Document limitations. |

## Measure the wiki MVP

Sources: [MVP scope §6](../wiki/MVP-Scope-and-Prioritization.md), [critical flows](../wiki/Critical-User-Flows.md), [evidence plan](../wiki/Evidence-Plan.md). Survey targets measure stated intent; do not reuse them as targets for actual APK behavior.

| Measure | Events and calculation |
|---|---|
| A1 — Walk and unlock | `hunt_started` on explicit start, `unlock_result` per request. Successful distinct hunts ÷ started distinct hunts; abandoned hunts remain in the denominator. Use an ephemeral `hunt_id` and start-distance bands `<100 m`, `100–199 m`, `200–299 m`, `≥300 m`. Bin by start and allow 24 h for the result before final reporting. |
| A1 — Content value | `vote_recorded` after a confirmed new vote. Count Good and Trap and their shares of all votes, with D’s post-read feedback as context. |
| N8 — Contribution | `post_result` per request. Count confirmed user posts by ephemeral `action_id`, deduplicating recovered timeouts. Exclude staff seeds. |
| A5/A6 — Safety and privacy | `location_permission_result`: denied ÷ resolved first app-requested decisions (`granted` or `denied`), excluding dismissals, status checks and retries. Count `report_recorded` only for confirmed new reports; pair with safety interviews. |
| Return visits | `app_opened` once per UTC day per opted-in install. Use a random pilot-only ID kept on-device and cleared on opt-out/reinstall. Report first-open installs seen again on UTC days 1–3 ÷ first-open installs with a complete three-day window. This measures installs, not people. |
| Technical reliability | Unexpected network, timeout or server failures ÷ observed `unlock_result` and `post_result` requests. Count request attempts separately from distinct hunts. Separate expected rejections (e.g. range, weak GPS, expiry, bad input). This is API reliability, not crash monitoring. |

## Collector contract

- Accept authenticated JSON batches (proposed max 20 events/16 KiB). Require `event_id` UUID, versioned event name, UTC occurrence time, app release, and event-specific allowlisted fields. Reject unknown fields, invalid enum values and out-of-window timestamps (proposed 48 h retry window). Apply per-session limits. Derive QA/pilot environment from deployment.
- Write one InfluxDB point per event. Preserve measurement, tag set and occurrence timestamp when retrying. Use `event_id` as an identity tag only for this low-volume pilot with short retention (e.g. 30 days, with evidence exported before expiry). Return `204` after the store acknowledges the write and `503` on temporary failure. Test partial writes and replay; the Gem actions do not wait for telemetry.
- Keep separate bucket-scoped write and read-only tokens. Never persist auth subjects, tokens, exact coordinates, message text or contact details. Send pilot install IDs only with `app_opened`, and keep raw identifiers out of panels and exports. Clear pending events and stop collection on opt-out.
- The app queue caps storage, drops expired entries, and retries temporary failures with backoff and unchanged event IDs. Lost offline events and opt-out bias must be noted in the report.

**Verification fixture:** include a successful, rejected and abandoned hunt; Good/Trap votes; a new report; a post retried with the same action ID; a permission denial; a timeout; and a second-day visit. Assert all six measures with raw counts, replay a batch to prove counts stay stable, verify unauthorized/malformed batches are rejected, and simulate an InfluxDB outage/recovery. Verify QA data stays out of the pilot dashboard.
