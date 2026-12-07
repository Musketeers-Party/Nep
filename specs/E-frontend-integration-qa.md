# E — Frontend integration, monitoring and QA

**Owner:** `@A-72`. Owns frontend startup/session recovery UI, typed API client and telemetry adapter used by A/C, plus CI and independent QA. B owns Go implementation and deployment; D owns signing and recruiting.

| Issue | Deliverable and acceptance |
|---|---|
| E1 — Integrate auth, API and startup UI | Use Supabase SDK for anonymous Auth only. Persist session and send bearer token through typed `fetch` to `EXPO_PUBLIC_API_BASE_URL`. Centralize timeout and redacted errors. Refresh once on auth expiry; retry writes only when retry-safe by contract and retain their idempotency data. Implement first-launch loading, offline/error, Retry and reconnect states. Publish fixtures and verify A/C handoffs on a signed build. |
| E2 — Monitoring | Integrate Expo-compatible Sentry; prove usage, outcome and intentional QA error/crash from the signed APK. Filter by environment/release and keep QA traffic separate. Respect opt-out before collection; scrub coordinates, message bodies, tokens, emails and persistent IDs from telemetry/breadcrumbs. |
| E3 — CI | Run frozen pnpm install, lint, `tsc --noEmit` and Expo unit tests from `App/`; with B, verify Go tests against temporary PostgreSQL in CI. If backend is separate, document its own workflow. Confirm route types on a clean runner and keep runtime secrets out of logs. |
| E4 — Release QA and evidence | Qualify the same candidate D distributes. Test fresh install/upgrade, post → second install discovers/unlocks, vote/report/moderation, denial → Settings → resume, approximate/stale GPS, empty map, offline draft/retry, invalid input, duplicate writes, expiry/hidden and session renewal. Record expected/actual, build/device, API revision, issue and evidence. Retest the affected task on the revised release. |

**Interaction metric:** distinct observed hunts successfully unlocked ÷ distinct observed hunts started. Emit `hunt_started` on deliberate start and `gem_unlock_result`/`gem_post_result` per real request. Use transient per-hunt correlation ID and coarse distance bands (`<100 m`, `100–199 m`, `≥200 m`); no precise location. Count user-created posts separately from seeds.

**Reliability metric:** unexpected API failures ÷ observed unlock/post requests, plus crash/error counts by release. Separate expected rejects (range, weak GPS, expiry) from transport, timeout and server failures. The unit is a request for reliability and a distinct hunt for interaction. Explain opt-out and missing offline events and compare with D’s observation notes. Supply a QA and monitoring appendix with raw counts, denominators, commands, limitations and interpretation.
