# C — Compose, read, rate and report

**Owner:** `@Chun`. **Coverage:** F5–F7, US06–US08. Uses A’s location adapter and E’s API/session adapter. Owns Figma comparison and screenshots of the implemented screens.

| Issue | Deliverable and acceptance |
|---|---|
| C1 — Compose | Collect category and plain text. Show length limit, public posting location and anonymous identity notice. Block invalid input, unreliable/denied GPS and unsupported areas. Persist draft through app restart or a failed request; keep request ID on unchanged retry after unknown outcome. |
| C2 — Post and return to the map | Show submitting state and prevent double taps. Keep draft on failure; clear on confirmed post or explicit discard. Return to the map and highlight the new pin. Confirm a second installation finds the persisted Gem. Emit post outcome via E’s adapter. |
| C3 — Unlocked actions | Display text, seed/anonymous label and expiry. Use “Hay · sống thêm 2 giờ” and “Không hay · tan sớm 4 giờ” once B confirms policy. Keep reporting separate and show confirmation. Reflect actual vote/expiry outcome; a successful Trap can expire a Gem immediately. |
| C4 — UX and tests | Compare actual screens with Assignment 2, including contrast, touch targets, compact screen, keyboard and scroll. Test validation, offline draft replay, successful post, duplicate vote, report confirmation and an expired Gem. Help D repeat the distance and vote comprehension questions. |

**Evidence:** signed APK walkthrough of posting and unlocked actions, validation/draft results, actual screenshots and explanations for Figma differences.

**Telemetry:** C2 reports post outcomes and C3 emits confirmed new votes and reports using E’s adapter and [event contract](telemetry.md).
