# Nép — Assignment 3 delivery plan

**Goal:** Ship an independently usable Android app that answers: will people walk to a Gem, and was the message worth the trip? Pilot in reviewed public areas in HCMC. Ship both complete flows: discover → walk → unlock → read → rate/report, and write → post at current location → see the Gem on the map → let a second user unlock it.

**Sources:** [MVP scope (F1–F8)](../wiki/MVP-Scope-and-Prioritization.md), [user stories (US01–US09)](../wiki/User-Stories.md), [critical flows](../wiki/Critical-User-Flows.md), [product decisions](../wiki/Evidence-Evaluation-and-Product-Decision.md), [evidence plan](../wiki/Evidence-Plan.md), and [Assignment 2 usability findings](../wiki/Usability-Testing-and-Design-Iteration.md). The Figma study informs the design; it does not count as Assignment 3 APK testing. `App/` currently contains the Expo starter and Supabase client scaffolding, and CI runs CodeQL. The work below is planned.

## Ownership

| Owner | Spec | First handoff | Reviewer |
|---|---|---|---|
| `@Neygun` | [A — Discovery, GPS and unlock](A-discovery.md) | Prove the map and fresh GPS on a signed APK; own navigation and location adapter | `@Chun` |
| `@IamPierrot` | [B — Go/Gin backend](B-backend.md) | Publish REST contract and deploy seeded list/unlock; sole backend implementer | `@A-72` |
| `@Chun` | [C — Compose, read, rate and report](C-contribution.md) | Build compose and unlocked actions against contract fixtures | `@Neygun` |
| `@imumex` | [D — Release and evaluation](D-release-evaluation.md) | Produce signed APK, recruit six users, own landing page, poster and report assembly | `@A-72` |
| `@A-72` | [E — Frontend integration and QA](E-frontend-integration-qa.md) | Implement first-launch/session UI, typed Gin client and telemetry; verify the signed build | `@IamPierrot` |

Use the existing GitHub organization and Project. Create issues `A1…E4` with one named assignee, F/US or rubric reference, dependencies, acceptance checks and links to the PR/evidence. B publishes payloads and deploys Gin; E implements client/session/telemetry; A owns router and shared location; C supplies compose/unlocked screens; D owns signing and field sessions.

## Pilot rules

- **Proposed defaults:** unlock at **≤20 m**, horizontal accuracy **≤15 m**, fix age **≤30 s**, base expiry **24 h**. The server owns these values and the UI displays the current policy. Validate fixes outdoors before the pilot. Location is foreground-only and client-reported; a phone fix is not proof against spoofing.
- One Good/Trap vote per anonymous identity per Gem after unlock: **Good +2 h / Trap −4 h**, atomic, capped at `created_at + 48 h`, never reviving expired Gems. A penalty can expire a Gem immediately. Reporting is separate and gives a moderator a record to review and hide.
- Show live pins with category, safe hint, estimated distance and staff seed label. Locked responses never contain text. Create only at the user's current location in a reviewed public zone. Retain a failed draft and show the newly posted pin on success.
- Default to Vietnamese and the Assignment 2 dark design. Show the unlock rule on map and locked detail and write out the vote consequences. Defer saved Gems, a separate Radar, media, private messages, custom TTL, push, background location and offline sync. Document significant scope or Figma changes with rationale.

## Dependencies

| Owner | Choice | Adoption check |
|---|---|---|
| A + D | Add `expo-location` and `react-native-maps` with `pnpm exec expo install` from `App/`; retain Expo Router and NativeWind. Use `Linking` if external directions help. | Prove tiles and location on signed Android 13 APK; confirm provider access/quota and restrict key to the package and signing fingerprint. |
| B | Go/Gin, `pgx/v5`, `golang-jwt/jwt/v5`, pinned Goose CLI, Go `testing`/`httptest`. Proposed: Supabase for managed Postgres and anonymous Auth only. | Verify real anonymous token and database connection in staging. Gin owns all Gem rules. No ORM, Redis or separate admin frontend for pilot. |
| C + E | Retain AsyncStorage, i18next, Expo and Supabase SDK for Auth; use built-in `fetch` and local React state. Add compatible `jest`, `jest-expo` and `@types/jest`. | Test critical state and validation with the Expo preset. Run `pnpm exec expo install --check` after native dependencies. |
| B + E | Use a [Gin telemetry collector, InfluxDB and Grafana](telemetry.md) for interaction and API reliability. | Prove both signals from a signed APK; verify release/environment separation, opt-out and replay handling. |
| D | EAS CLI and standalone APK profile; `eas build --platform android --profile pilot` once configured. | One signed APK per release, install and upgrade from download link on Android 13 without Metro. |

## Milestones

1. **Week 1 — Risk checks and vertical slice.** B publishes contracts and deploys a reviewed seed; E connects anonymous auth and Gin; A and D load map tiles and unlock the seed on a signed Android 13 APK. Measure outdoor GPS before freezing policy. C prepares screens with contract fixtures, D recruits, and E proves telemetry.
2. **Week 2 — Pilot-ready.** Connect both flows, prove cross-install posting and reading, and cover permission, offline, expiry, retries and moderation. Tag the pilot. Verify clean download/install, live seeds, operational backend and telemetry; publish landing page before sessions.
3. **Week 3 — Real use and improvement.** At least five people outside the team use the APK. Combine observations with usage and reliability metrics. Where feasible, ship one meaningful evidence-backed fix and re-run the task on the revised build. File unresolved issues with next steps. Record pilot and revised release versions separately.
4. **Submission gate.** Have a non-team reviewer install/use the APK from the PDF links. Verify tag/APK match, all links are accessible, seeds are live and the backend will remain up through grading. Work backward from the class deadline and protect user-test time.

## Rubric and evidence

- **Documentation (20%):** one `GROUP_NAME_report.pdf`: product and MVP changes (A), actual architecture/data flow and decisions (B), Figma differences/screenshots (C), deployment/distribution and field findings (D), testing and monitoring (E). All five document actual contributions, challenges and AI use. Distinguish implemented, partial and future work.
- **Implementation (40%):** end-to-end functionality, signed Android 13-compatible APK with matching version, deployed web service, source, setup instructions, deploy config, CI and test evidence.
- **Release/evaluation (40%):** public landing page and APK, A0 showcase PDF, at least five real users on the APK, analyzed interaction and reliability metrics, verified improvement and open issues.
- **PDF links:** organization/repos/wiki, GitHub Project, APK, landing page, A0 poster, real Figma and Behance links, test evidence, anonymized field evidence, monitoring analysis and [AI contribution documentation](../AI_ASSISTANCE.md) in each source repository.
