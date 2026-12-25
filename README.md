# Nép - Hidden Gems

[![CodeQL Security Check](https://github.com/Musketeers-Party/Nep/actions/workflows/vul_check.yml/badge.svg)](https://github.com/Musketeers-Party/Nep/actions/workflows/vul_check.yml)
[![Release](https://github.com/Musketeers-Party/Nep/actions/workflows/release.yml/badge.svg)](https://github.com/Musketeers-Party/Nep/actions/workflows/release.yml)

**Discover hidden messages. Explore real places. Leave something behind.**

Nép is a location-based social exploration app that transforms everyday walks into treasure hunts. Discover anonymous messages called **Gems** scattered across the map, visit their locations to unlock them, and create your own for others to discover.

[Website](https://musketeers-party.github.io/Landing-page/#nep) · [Releases](https://github.com/Musketeers-Party/Nep/releases) · [Roadmap](https://github.com/orgs/Musketeers-Party/projects/1) · [Documentation](https://github.com/Musketeers-Party/Nep/wiki)

## Features

- **Explore** — Discover nearby Gems by category and distance through an interactive map.
- **Unlock** — Reveal hidden messages by physically approaching their locations.
- **Create** — Leave anonymous text Gems at approved public locations.
- **React** — Rate discovered Gems as Good or Trap.
- **Report** — Flag inappropriate content to help maintain a safe community.
- **Authentication** — Sign in with Google, phone number, or a guest account.

## Installation

Android test builds are available on the [GitHub Releases](https://github.com/Musketeers-Party/Nep/releases) page.

Pre-release builds are intended for testing and development.

## Getting Started

### Prerequisites

- Node.js
- pnpm
- Android Studio or a physical Android device
- A configured backend and Supabase project

### Local Development

Clone the repository and install dependencies:

```bash
git clone https://github.com/Musketeers-Party/Nep.git
cd Nep/Nep

pnpm install --frozen-lockfile
```

Configure the environment:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | Backend origin without the `/v1` suffix |
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable or anon key |

For local backend development, use `http://10.0.2.2:8080` on an Android emulator or your computer's LAN IP on a physical device.

Start the development server:

```bash
pnpm start
```

Run the Android application:

```bash
pnpm android
```

### Authentication Setup

Configure the following authentication providers in your Supabase project:

| Provider | Configuration |
|---|---|
| Phone | Enable phone authentication and configure an SMS provider |
| Google | Configure Google OAuth and register `nep://welcome` as an allowed redirect URL |
| Guest | Enable anonymous sign-ins |

Foreground location permission is required to access the main application. Changes to native dependencies or permission configurations require rebuilding the Android application.

### API Integration

The API client handles backend requests, Supabase authentication, response parsing, and error handling.

```typescript
import { apiRequest } from '@/utils/api';

const policy = await apiRequest('/v1/policy', {
  authenticated: false,
});

const profile = await apiRequest('/v1/users/me');
```

Authenticated requests use the current Supabase session. Failed requests throw an `ApiError` containing the HTTP status and backend error code.

## Contributing

Contributions, bug reports, and feature suggestions are welcome.

Before submitting a pull request, run:

```bash
pnpm lint
pnpm exec tsc --noEmit
```

- [Issue Tracker](https://github.com/Musketeers-Party/Nep/issues)
- [Project Board](https://github.com/orgs/Musketeers-Party/projects/1)
- [Product Wiki](https://github.com/Musketeers-Party/Nep/wiki)
- [Contribution and AI Assistance Record](AI_ASSISTANCE.md)

## License

Distributed under the [MIT License](LICENSE).

Copyright © 2026 Musketeers
