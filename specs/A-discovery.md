# A — Discovery, GPS and unlock

**Owner:** `@Neygun`. **Coverage:** F1–F4, US01–US05. Owns app navigation, map, locked detail and shared foreground location adapter. E supplies the Gin API client; C supplies unlocked detail.

| Issue | Deliverable and acceptance |
|---|---|
| A1 — Map and GPS spike | With D, prove map tiles and foreground location on a signed Android 13 build at a reviewed public site. Record outdoor accuracy, denial, approximate location and disabled location services. Report GPS results to B before finalizing thresholds. |
| A2 — Nearby map | Replace the starter home. Show user location, live pins, safe hints, distance and staff seed label. Add “Bắt đầu từ đây” guidance, loading/empty and offline/retry states. Refresh on foreground resume, after posting and when a Gem becomes unavailable. |
| A3 — Foreground location | Explain why before permission request. Handle denial via Settings, unreliable or stale fixes with status and retry. Stop updates when the screen or app is inactive. Expose the shared fresh-fix adapter to C; request a fresh fix at unlock. |
| A4 — Approach and unlock | Show distance, policy radius and accuracy on locked detail. Emit hunt start only for a deliberate start and give E each real unlock outcome. Use E’s client; pass the unlocked result to C. Keep selected Gem on network failure; return to the map on expiry/hidden and enable retry for poor fix or out-of-range. |

**Evidence:** map and locked-state screenshots, one outdoor inside/outside walkthrough, denial → Settings → resume, empty map, offline retry and expiry while walking. Unit-test stale/poor fixes and error mapping. Check that a user can see the radius rule without onboarding.

**Telemetry:** A3 emits the first resolved permission decision; A4 emits hunts and unlock outcomes using an ephemeral hunt ID and coarse start-distance band. Use E’s adapter and [event contract](telemetry.md).
