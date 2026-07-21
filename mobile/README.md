# Presenza — mobile app

Expo (React Native) client for Presenza. Part of the [`teoheres/presenza`](../) monorepo
— see the [root README](../README.md) for the overall project and backend setup.

## Structure

```
mobile/
├── App.js                bootstraps session, switches between the screens below
├── src/
│   ├── api.js              API client (requestOtp/verifyOtp/submitAgeGate/
│   │                        registerPushToken/getMe/refreshSession/getHealth)
│   ├── session.js          expo-secure-store wrapper (persists tokens + ageVerified)
│   ├── push.js             registerForPushNotificationsAsync() — best-effort, null-safe
│   ├── styles/theme.js     shared color/spacing tokens
│   └── screens/
│       ├── PhoneEntryScreen.js
│       ├── OtpVerifyScreen.js
│       ├── AgeGateScreen.js
│       └── HomeScreen.js   placeholder post-onboarding screen
└── package.json
```

No navigation library — onboarding is a single linear flow (phone → OTP → age gate →
home), so `App.js` just switches on a `screen` state.

## Running it

From this directory:

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `i` for the iOS Simulator / `a` for Android.

The backend base URL is resolved automatically from the Expo dev server's host (works
from a physical device or the Android emulator, not just the iOS simulator — no
manual LAN IP needed). Override with `EXPO_PUBLIC_API_URL` if pointing at a deployed API.

Make sure the backend is running first (see the [root README](../README.md)) —
`GET /v1/health` should return `{ "status": "ok", "db": true }` before testing the app.

## Session boot logic

On launch, `App.js` calls `GET /v1/me` with the stored access token and routes off the
server's `age_verified` — not the locally cached flag. A `401` triggers one
`POST /v1/auth/refresh` attempt (using the stored refresh token) and a retry; if that
also fails, the session is cleared and you land back on phone entry. Any other error
(network down, API unreachable) falls back to the locally stored `ageVerified` flag
instead of logging you out, so the app stays usable offline.

## Push notifications — not yet fully wired

`src/push.js` requests permission and fetches an Expo push token, but three things are
still missing before it can actually produce a token: an EAS project (`eas init`,
requires an Expo account), a physical device (the simulator can't get a real APNs
token), and — on Android — a development build (Expo Go dropped remote push support
there from SDK 53). Until then this code silently no-ops, by design.

## Roadmap

- [x] Health-check scaffold
- [x] Phone entry / OTP / 18+ age gate onboarding
- [x] Push token registration (plumbing — see caveat above)
- [ ] Profile creation
- [ ] Venue QR check-in
- [ ] Matching + chat UI
