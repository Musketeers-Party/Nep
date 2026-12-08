# E — Frontend integration, monitoring and QA

**Owner:** `@A-72`. Owns frontend startup/session recovery UI, typed API client and telemetry adapter used by A/C, plus CI and independent QA. B owns Go implementation and deployment; D owns signing and recruiting.

| Issue | Deliverable and acceptance |
|---|---|
| E1 — Integrate auth, API and startup UI | Use Supabase SDK for anonymous Auth only. Persist session and send bearer token through typed `fetch` to `EXPO_PUBLIC_API_BASE_URL`. Centralize timeout and redacted errors. Refresh once on auth expiry; retry writes only when retry-safe by contract and retain their idempotency data. Implement first-launch loading, offline/error, Retry and reconnect states. Publish fixtures and verify A/C handoffs on a signed build. |
| E2 — Mobile telemetry | Implement a consent-aware adapter and bounded retry queue. Integrate A/C events and prove data reaches Gin/InfluxDB from a signed QA APK. |
| E3 — CI | Run frozen pnpm install, lint, `tsc --noEmit` and Expo unit tests from `App/`; with B, verify Go tests against temporary PostgreSQL in CI. If backend is separate, document its own workflow. Confirm route types on a clean runner and keep runtime secrets out of logs. |
| E4 — Release QA and evidence | Qualify the same candidate D distributes. Test fresh install/upgrade, post → second install discovers/unlocks, vote/report/moderation, denial → Settings → resume, approximate/stale GPS, empty map, offline draft/retry, invalid input, duplicate writes, expiry/hidden and session renewal. Record expected/actual, build/device, API revision, issue and evidence. Retest the affected task on the revised release. |
| E5 — Grafana | Provision the read-only dashboard, verify panels with the shared fixture, exclude QA data, and export anonymized evidence for D. |

See the [telemetry spec](telemetry.md) for the five wiki measures, API reliability, event contract and verification fixture. Supply raw counts, denominators, limitations and interpretation in the QA and monitoring appendix.
