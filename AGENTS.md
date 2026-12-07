# Nep

## Development

- Run commands from `App/`, the Expo package root. Install with `pnpm install --frozen-lockfile`; `App/.npmrc` configures hoisted dependencies.
- Start Metro with `pnpm start`, or use `pnpm android` / `pnpm ios` to open the app on a device or simulator. `pnpm prebuild` generates the ignored `android/` and `ios/` directories.
- Run `pnpm lint` for ESLint followed by Prettier, and `pnpm exec tsc --noEmit` for types. For a focused check, use `pnpm exec eslint <file>` and `pnpm exec prettier --check <file>`. There is no test script; CI runs CodeQL only.
- Expo Router typed routes are enabled. If route types are missing or stale, run `pnpm start` to regenerate `.expo/types`; those files and `expo-env.d.ts` are ignored.

## App wiring

- `App/app/_layout.tsx` loads global styles and initializes translations. The root stack contains the drawer and `/modal`; `(drawer)/(tabs)/` nests tabs inside the drawer. `@/` resolves to `App/`.
- NativeWind scans `App/app/` and `App/components/` only. Update `App/tailwind.config.js` if you put class names in another directory.
- `App/translation/index.ts` registers locales and sets English as the fallback. Update `en.json` and `fr.json` together when changing translation keys.
- `App/utils/supabase.ts` creates the client on import and expects `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `App/.env`. No route currently imports it.

## Product docs

- `wiki/` is a separate Git submodule. If it is missing, run `git submodule update --init wiki` from the repo root. Start with `wiki/Home.md` for product scope and research.
- [Assignment 3 plan and owner specs](specs/README.md) define scope and handoffs. `@IamPierrot` owns the Go/Gin backend; `@A-72` owns frontend integration and QA.

## Required contribution log

- Before handing off any project contribution, add or update its entry in [AI_ASSISTANCE.md](AI_ASSISTANCE.md) in the same change. This applies to code, tests, docs, design, analysis and release work, including independent student work (`L0`, tool `None`). Related edits may share one entry if each contribution is covered.
- Record the activity/files, responsible students, actual AI tool and L0–L3 level, AI and student contributions, and verification evidence. Mark unknown details `Pending contributor confirmation`; never invent authorship, verification or results. Add a source comment or reference for substantial AI-generated code.
