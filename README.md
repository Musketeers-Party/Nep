# Nép — Hidden Gems

**Find a Gem. Walk there. Unlock a message someone left behind.**

Nép turns everyday walks into a treasure hunt. Gems are anonymous messages tied to real places: the map gives you a hint, but you have to get close to read the message. You can leave a Gem of your own for someone else to find.

[Landing page](https://musketeers-party.github.io/Landing-page/#nep) · [Project board](https://github.com/orgs/Musketeers-Party/projects/1) · [Report an issue](https://github.com/Musketeers-Party/Nep/issues)

## How it works

1. **Discover:** Browse nearby Gems by theme and distance.
2. **Unlock:** Walk to a Gem to reveal its message.
3. **React or leave your own:** Rate a message Good or Trap, report inappropriate content, or post a text Gem at an approved public location.

## Availability

Download test APKs from [GitHub Releases](https://github.com/Musketeers-Party/Nep/releases) when available.

### Android prereleases

In **Settings → Secrets and variables → Actions → Secrets**, set `EXPO_PUBLIC_API_BASE_URL` (a reachable HTTPS origin without `/v1`), `EXPO_PUBLIC_SUPABASE_URL`, and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. These values ship in the APK. Use the Supabase publishable or anon key and keep server credentials private.

Push a version tag on a commit containing the [APK workflow](.github/workflows/release.yml):

```sh
git tag 0.0.2
git push origin 0.0.2
```

Tags like `v0.0.2` also work. The workflow sets the Android version name from the tag and the version code from the workflow run number. It attaches `Nep-<tag>.apk` to a GitHub prerelease. The standalone build uses Expo's default debug signing key for testing only.

## Run locally

Install Node.js and pnpm, then run from the repository root:

```sh
cd Nep
pnpm install --frozen-lockfile
pnpm start
```

### Backend connection

Set `EXPO_PUBLIC_API_BASE_URL` in `Nep/.env` to the backend origin, without `/v1`. See [`Nep/.env.example`](Nep/.env.example). Use `http://10.0.2.2:8080` for the Android emulator, your computer’s LAN IP for a physical phone, or the deployed HTTPS URL. Reload Expo after changing the setting.

```ts
import { apiRequest } from '@/utils/api';

const policy = await apiRequest('/v1/policy', { authenticated: false });
const profile = await apiRequest('/v1/users/me');
```

Protected calls use the current Supabase session; set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` to the project URL and publishable key and sign in first. For JSON writes pass `{ method: 'PATCH', json: { username: 'new-name' } }`. The bridge returns the response’s `data` (or `undefined` for `204`) and throws `ApiError` with the HTTP status and backend error code.

### Onboarding sign-in

- **Phone:** Enable Phone under Supabase **Authentication → Sign In / Providers** and configure an SMS provider for OTP delivery.
- **Google:** Enable Google there and configure its OAuth client. In the Google OAuth client, allow the callback URL shown by Supabase. In **Supabase → Authentication → URL Configuration → Redirect URLs**, add `nep://welcome`. Use an Android development or release build to test this scheme.
- **Guest:** Enable anonymous sign-ins in the same Supabase project. Guest sign-in creates an anonymous Supabase session and still requires a nickname and foreground location permission.

Rebuild the Android app after adding the location package or changing its permission configuration. The main app opens only after Android grants foreground location permission.

This starts the Expo development app. With an Android emulator or device available, use `pnpm android` from `App/`. Run `pnpm lint` and `pnpm exec tsc --noEmit` before opening a pull request.

## Project documentation

- [Product wiki](https://github.com/Musketeers-Party/Nep/wiki) — research, scope, and user flows
- [Contribution record](AI_ASSISTANCE.md) — contribution and AI disclosures

## License

[MIT](LICENSE) © 2026 Musketeers
