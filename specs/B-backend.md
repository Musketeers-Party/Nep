# B — Go/Gin backend

**Owner:** `@IamPierrot`. Expo → HTTPS Gin → PostgreSQL. Proposed: Supabase for managed Postgres and anonymous Auth. Gin is the only Gem data/API path. Start a single `Backend/` Go module unless the organization already has a backend repo. Use Gin, `pgxpool`, `golang-jwt/jwt/v5`, pinned Goose CLI and Go `testing`/`httptest`. Keep the migration SQL, fixtures, Dockerfile and deploy instructions with the backend source.

| Issue | Deliverable and acceptance |
|---|---|
| B1 — Bootstrap and contract | Publish `/v1` JSON examples, stable error codes and fixtures to E. Deploy staging over HTTPS, expose readiness, migrate DB and seed one reviewed public location. Prove that a standalone APK can list and unlock it. |
| B2 — Identity and read path | Verify bearer token signature, issuer, audience, expiry and subject using the provider’s public keys, with allowed algorithm and key rotation. Confirm asymmetric signing in staging. Use verified subject for identity, never a user ID supplied by the client. Return bounded live, visible pins without private text. Check fix age, accuracy and distance before recording unlock and returning text. |
| B3 — Writes and moderation | Validate approved zone, allowed category and trimmed text (proposed max 280 characters). Use author + request ID uniqueness; unchanged retry returns the original result, changed payload conflicts. Gate voting/reporting on recorded unlock and live visibility. Apply a vote and expiry change in one transaction using DB time; return the recorded outcome on same-choice retry. Deduplicate reports by user/Gem and let an authorized moderator review/hide a Gem. |
| B4 — Operations and tests | Keep Gem tables outside exposed provider APIs; separate app and migration DB roles. Bound requests/results, add request deadlines and pilot write throttles. Log status and latency without coordinates, bodies or tokens. Document migrations, deployment, rollback, seed refresh and moderator ownership. Keep the API available through grading. |
| B5 — Collector | Implement `POST /v1/telemetry` with bounded authenticated batches and idempotent InfluxDB writes. Verify replay and outage recovery; see the [telemetry contract](telemetry.md). |

## Proposed REST contract

| Route | Successful result |
|---|---|
| `GET /healthz` | DB readiness without internals. |
| `GET /v1/policy` | Radius, accuracy/age limits, base TTL and vote effects. |
| `POST /v1/gems/nearby` | Center coordinates → bounded pins with ID, pin coordinates, category, safe hint, distance, expiry and staff seed label. No private text or user IDs. |
| `POST /v1/gems/:id/unlock` | Current fix (coordinates, accuracy and capture time) → message, metadata and caller’s existing vote, while Gem is available. |
| `POST /v1/gems` | Category, message, current fix and request ID → new safe pin. |
| `POST /v1/gems/:id/rating` · `POST /v1/gems/:id/reports` | Good/Trap or bounded report reason → confirmed action; vote returns updated expiry. |

Use `{ "code": "…", "message": "…" }` and document HTTP status mappings for `UNAUTHORIZED`, `INVALID_INPUT`, `LOW_ACCURACY`, `STALE_FIX`, `OUT_OF_RANGE`, `OUTSIDE_ZONE`, `NOT_UNLOCKED`, `GEM_UNAVAILABLE`, `ALREADY_RATED`, `IDEMPOTENCY_CONFLICT` and `RATE_LIMITED`. Validate coordinate ranges and future/stale timestamps. Store `zones`, `gems`, `unlocks`, `ratings`, `reports` and creation idempotency fields. Check visibility and expiry on every operation. Keep only necessary pin coordinates, never raw unlocker fix history. A simple bounded distance search is sufficient for pilot; ensure any prefilter does not exclude nearer pins. Seed with an authorized command that does not disturb user content or reports.

**Evidence:** `go test ./...`, `go test -race ./...` in CI, and real Postgres tests for access, radius and bad fixes, concurrent duplicates, expiry and cap, timeout retry, hidden content, and moderation. Use two mobile sessions for deployed post → list → unlock. Supply backend diagram, data flow, deployment records and rationale in report. Document that anonymous identity can reset on reinstall and GPS can be spoofed.
