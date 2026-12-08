# D — Release, field evaluation and submission

**Owner:** `@imumex`. Owns signing/distribution, promotion, field sessions and final PDF. E owns CI, telemetry and independent QA; B owns backend deployment.

Use [E’s Grafana dashboard](telemetry.md) for counts and denominators. Keep post-read and safety interview observations separate and link anonymized evidence in the report.

| Issue | Deliverable and acceptance |
|---|---|
| D1 — Signed Android APK | Set application ID and standalone EAS APK profile (`android.buildType: apk`). Protect signing credentials. Verify clean download, Android 13 install and upgrade, map/GPS/backend and cold start without Metro. Publish one APK per release and record Git tag, build ID and deployed API revision. |
| D2 — Reproducible release | Update the README when actual setup, env, build and install steps exist. Document anonymous first launch and link backend/deploy and E’s checks. Use linked manual EAS logs if release automation would take time away from real-user testing. |
| D3 — Field readiness | With A/B, choose reviewed accessible public sites and refresh labelled seeds. Verify consent/telemetry opt-out and assign a moderator. Exclude internal QA traffic from findings. |
| D4 — Landing page and poster | Update Assignment 2 page with product description/value, core features, real screenshots, direct download, install instructions, pilot service area and feedback. Export **A0 PDF (841 × 1189 mm)** with benefits, visuals and landing link/QR. Verify links in a private browser. |
| D5 — Actual user testing | Recruit six to secure at least five outside the team, targeting 18–30 year olds in HCMC with student and working participants where possible. Observe direct use of the signed APK. Obtain recording consent separately; share anonymized evidence only. |
| D6 — Improve and submit | Rank issues by observed impact/frequency. Where feasible, ship one meaningful fix and verify on the revised APK with E. Open issues for unresolved work. Assemble `GROUP_NAME_report.pdf`, link all deliverables and check access. |

**Study tasks:** install/start from landing page; choose and walk to a Gem; unlock/read; explain Good vs Trap and rate; post text and find the pin. Use a designated test Gem to practice reporting. Ask whether the walk was worthwhile, how close they need to be, what Trap does, what was difficult and what they would change. Record participant code, version/device, expected/actual, unaided/helped/failed, elapsed time, retries and issue IDs. Treat prompted completion separately from voluntary use. Compare with E’s metrics; report raw counts and limitations.

**PDF links:** organization/repos/wiki, GitHub Project, APK, public landing page, A0 poster, actual Figma and Behance pages, test evidence, anonymized evaluation evidence, monitoring analysis and `AI_ASSISTANCE.md` from each source repo. The wiki has a Figma placeholder; get the real link from the design owner.
