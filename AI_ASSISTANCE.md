# AI Assistance

Record every project contribution here, including independent work (`L0`, tool `None`). Group related edits in one entry rather than logging each completion or formatting edit individually. Significant AI use also belongs in the final report’s AI Usage and Contribution Statement.

## Contribution levels

| Level | Meaning |
|---|---|
| L0 — Independent work | Students completed the work without AI assistance. |
| L1 — AI-assisted work | AI provided suggestions, explanations, reviews, or debugging help; students did the main work. |
| L2 — AI-generated with substantial student contributions | AI generated part of the initial work; students substantially developed, modified, integrated, and verified it. |
| L3 — Predominantly AI-generated work | AI generated most of the work, with limited student contribution. Disclosure does not make this work eligible under course policy. |

## Contribution log

| Activity / files | Responsible student(s) | AI tool and level | AI contribution | Student contribution | Verification / evidence |
|---|---|---|---|---|---|
| | | | | | |
| Mobile backend bridge (`Nep/utils/api.ts`, `Nep/.env.example`, `README.md`) | IamPierrot | Codex (GPT-6.2 Sol) — L1 (IamPierrot-verified & modified) | Added configurable HTTP calls, Supabase bearer headers, and backend response/error handling. | Requested the bridge, specified its location, and verified it works. | Student reported successful verification; test details were not provided. Typecheck and scoped lint/format passed. Mocked smoke checks covered public and protected requests, JSON writes, `204`, and error responses. |

Add or update the covering entry before handoff. Link the relevant PR, commit, or test record where available. Mark unknown details `Pending contributor confirmation`. For substantial AI-generated code, add a source comment or reference pointing to its entry here.
