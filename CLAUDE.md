# Presenza — project context

Context file for Claude Code. Read this first before making changes.

## What Presenza is

A location-based social app for meeting people at the same venue, in the moment.
Users check in to a venue (via QR), see others who are verifiably present right now,
match mutually, chat briefly, and are nudged to meet in person. Privacy-first and
time-limited by design: presence, photos, and chats all expire.

- **Launch market:** Bucharest, Romania (single city for v1). UI copy in Romanian.
- **Audience:** 18+ only. Age gating and safety are core, not optional.
- **Name:** "Presenza" is a working title; trademark checks pending.

## Tech stack

| Layer | Choice |
|---|---|
| Mobile | React Native (Expo), JS, no navigation lib yet |
| Backend | Node.js + Express, ES modules (`"type": "module"`) |
| Database | PostgreSQL, hosted on Supabase (pooler URI, port 6543) |
| Auth tokens | JWT (`jsonwebtoken`) |
| Realtime (later) | WebSockets |
| Push (later) | FCM / APNs |

Developer is on an M3 MacBook Air. Node 20+.

## Repo layout

This is a **monorepo**: backend at the root, mobile app under `mobile/`. Both live in
the same GitHub repo (`teoheres/presenza`) and share one commit history — they are
not separate repos, despite `mobile/` having its own `CLAUDE.md`/`AGENTS.md`.

```
presenza/                       (repo root — backend)
├── migrations/
│   ├── 001_users_and_otp.sql   users + phone_otps tables
│   ├── 002_push_tokens.sql     push_tokens table
│   └── 003_photos.sql          photos table (multiple photos per user)
├── src/
│   ├── server.js               Express app, mounts /v1/health, /v1/auth, /v1/push, /v1/me, /v1/photos
│   ├── db.js                   pg Pool + pingDb()
│   ├── otp.js                  code gen/hash, dev SMS stub (logs to console)
│   ├── tokens.js               JWT access/refresh helpers (signAccessToken/signRefreshToken/verifyToken)
│   ├── age.js                  birth-date parsing + age calculation
│   ├── storage.js              dev-stub photo storage (local ./uploads, swappable)
│   ├── migrate.js              runs migrations/*.sql in order
│   ├── middleware/
│   │   └── auth.js             requireAuth — verifies access token, sets req.userId
│   └── routes/
│       ├── health.js           GET /v1/health
│       ├── auth.js             POST /v1/auth/otp/request, /otp/verify, /age-gate, /refresh
│       ├── push.js             POST /v1/push/register
│       ├── me.js               GET /v1/me, PATCH /v1/me (name/interest_tags)
│       └── photos.js           GET/POST /v1/photos, DELETE /v1/photos/:id
├── uploads/                    dev-stub photo storage output (gitignored)
├── .env.example
├── package.json                 scripts: dev, start, migrate
└── mobile/                      Expo app (React Native, JS)
    ├── App.js                   bootstraps session, switches between the 4 screens below
    ├── src/
    │   ├── api.js                API client (requestOtp/verifyOtp/submitAgeGate/
    │   │                          registerPushToken/getMe/refreshSession/getHealth)
    │   ├── session.js            expo-secure-store wrapper (persists tokens + ageVerified)
    │   ├── push.js               registerForPushNotificationsAsync() — best-effort, null-safe
    │   ├── styles/theme.js       shared color/spacing tokens
    │   └── screens/
    │       ├── PhoneEntryScreen.js
    │       ├── OtpVerifyScreen.js
    │       ├── AgeGateScreen.js
    │       └── HomeScreen.js     placeholder post-onboarding screen; fires push registration
    └── package.json
```

## Current state — what's done

Sprint 1 (foundation + auth) is **complete**:

- [x] Scaffold: app ↔ API ↔ DB verified end to end via `/v1/health`
- [x] `users` and `phone_otps` tables (migration 001)
- [x] OTP request + verify endpoints, returning JWT access/refresh + `is_new_user`
- [x] **18+ age gate** — `POST /v1/auth/age-gate` (requires access token), server-side age calc, sets `birth_date`/`age_verified`
- [x] **Mobile phone-entry / OTP / age-gate screens** — `mobile/App.js` + `mobile/src/screens/`
  (PhoneEntry → OtpVerify → AgeGate → Home placeholder), session persisted via
  `expo-secure-store`. Replaces the old health-check-only screen.
- [x] **Push token registration** — `push_tokens` table (migration 002) + `POST
  /v1/push/register` (upserts on `token`, reassigning ownership if a device
  re-registers under a different user), plumbed from `HomeScreen` via
  `mobile/src/push.js`. See caveat below — this is plumbing, not yet delivering
  real pushes.

Sprint 2 (profile + compatibility) is starting. Task 0 (auth groundwork) is **done**:

- [x] **`POST /v1/auth/refresh`** — exchanges a valid, non-expired refresh token for a
  fresh access token (`src/routes/auth.js`). Validates `type === 'refresh'` and that
  the user still exists; returns `401 no_user` if not.
- [x] **`GET /v1/me`** (new `src/routes/me.js`) — the authenticated user's own row
  (id, phone, name, avatar, birth_date, age_verified, interest_tags, created_at).
- [x] **Mobile boot now trusts the server, not the local flag** — `mobile/App.js`
  calls `getMe()` on launch and routes off the server's `age_verified`; on a `401`
  it attempts one `refreshSession()` and retries `getMe()` before giving up and
  logging out; on a non-auth error (network/server down) it falls back to the
  locally stored `ageVerified` flag rather than punishing the user for being offline.

Task 1 (profile model + edit) is **done**:

- [x] **`PATCH /v1/me`** (`src/routes/me.js`) — true partial update: only
  `first_name`, `last_name`, `interest_tags` are editable (not `phone`, `birth_date`,
  `age_verified` — those stay controlled by OTP verify / the age gate). Validates
  names (1–50 chars) and tags (≤10 tags, ≤30 chars each, exact-match deduped);
  `400 no_fields` if the body has none of the three recognized fields. Returns the
  updated row in the same shape as `GET /v1/me`. No new migration — the columns
  already existed from migration 001. `avatar_url` is intentionally not editable here;
  that's the next task (real photo upload, not just a text column).

Task 2 (photos) is **done**:

- [x] **`photos` table** (migration 003) — multiple photos per user, ordered by
  `position`, not a single `avatar_url` column. `avatar_url` itself is untouched/unused
  for now; dropping it is a separate future decision.
- [x] **`GET/POST /v1/photos`, `DELETE /v1/photos/:id`** (`src/routes/photos.js`) —
  upload is `multipart/form-data` (field `photo`) via `multer` (memory storage, 5MB
  limit), validated to JPEG/PNG/WEBP only, capped at 6 photos per user
  (`400 max_photos_reached`); delete is scoped to `WHERE id = $1 AND user_id = $2`
  (404, not 403, if it's not yours — doesn't leak whether the id exists).
- [x] **`src/storage.js`** — dev-stub photo storage: writes to a local `./uploads/`
  (gitignored, served via `express.static` in `server.js`), returns a `/uploads/<file>`
  URL. Deliberately the *only* file that touches the filesystem, so swapping in real
  Supabase Storage/S3 later means changing this one module, nothing else.

## Key decisions already made (don't undo without reason)

- **SMS is a dev stub.** `src/otp.js` `sendSms()` logs the code to the server
  console in development — no Twilio needed yet. Real provider goes in that one
  function later. Do not print codes in production or return them in API responses.
- **OTP security baseline:** codes stored as SHA-256 hash only, constant-time
  compare, 5-min expiry, 5 attempts max, single-use (burned on verify).
- **Rate limiting is in-memory** in `auth.js` (3/phone/10min). Move to Redis before
  real traffic (Redis arrives in sprint 3 anyway).
- **`users`' `birth_date` + `age_verified`** columns are set by the age gate
  (`POST /v1/auth/age-gate`, requires access token, computes age server-side,
  rejects under-18 without persisting their birth date).
- **API is versioned under `/v1`.**
- **Mobile has no navigation library.** `mobile/App.js` holds a single `screen` state
  and switches between four screen components — it's a linear onboarding flow with no
  back-stack, so react-navigation would be unused weight. Revisit once there's a real
  post-onboarding nav structure (tabs, stacks) to justify it.
- **Mobile session persistence via `expo-secure-store`.** `mobile/src/session.js` stores
  `{ phone, accessToken, refreshToken, ageVerified }` as one JSON blob. Boot no longer
  trusts the local `ageVerified` flag as the primary source of truth — see the
  `GET /v1/me`-driven boot logic above. The stored flag is now only a network-outage
  fallback.
- **Refresh tokens are not revocable server-side.** The 30-day refresh token is a
  bare JWT — `POST /v1/auth/refresh` only checks signature/expiry/user-exists, there's
  no server-side token list or version to invalidate early. Logout only clears it
  client-side. Fine for MVP; before real account security, store refresh tokens (or a
  per-user token version) server-side so they can be revoked.
- **Mobile dev API URL is auto-resolved**, not hardcoded to `localhost` — `mobile/src/api.js`
  reads `Constants.expoConfig.hostUri` (from `expo-constants`) to get the LAN IP Expo Go
  connected through, so it works from a physical device / Android emulator, not just the
  iOS simulator. Override with `EXPO_PUBLIC_API_URL` if needed.
- **`push_tokens` is its own table**, not a `users` column — a user can have multiple
  devices, and a device's token can outlive a logout/relogin. Keyed unique on `token`;
  registering upserts and reassigns `user_id`, so a shared/reinstalled device always
  points at whoever is currently logged in on it, never accumulates stale duplicates.
- **Push token registration is real, but delivery isn't testable yet.**
  `mobile/src/push.js` is written to fail soft to `null` (never throws) because none of
  the three things a real Expo push token needs are in place: an EAS project id in
  `app.json` (`eas init`, needs your own Expo account — not something done for you),
  a physical device (the simulator can't get a real APNs token), and — for Android
  specifically — a development build (Expo Go dropped remote push support for Android
  on SDK 53+). Do the `eas init` + physical-device pass before believing push tokens
  are actually reaching the backend.
- **Photo storage is a local-filesystem dev stub, not real cloud storage.**
  `src/storage.js` writes to `./uploads/` on whatever machine runs the API — this does
  **not** survive redeploys and won't work at all across multiple server instances.
  Neither Supabase Storage nor S3-compatible storage is configured yet (and
  `DATABASE_URL` itself is still local dev Postgres, not a real Supabase project).
  Swap `savePhoto`/`deletePhoto` in `src/storage.js` for a real provider before
  anything beyond local dev depends on uploaded photos persisting.

Note: self-declared DOB is an age *gate*, not verified age. Stronger verification and
a GDPR/legal review are needed before public launch — that's a legal task, not code.

## Next task — sprint 2, task 3: compatibility quiz

Task 2 (photos) is done. Next: the compatibility quiz (questions + a user's answers —
schema and question set not decided yet), which feeds the hidden compatibility score
(also not designed yet — likely a per-pair or per-user-vector score computed from quiz
answers). Mobile profile/quiz screens still come last, after the score exists. No code
for this yet.

## Roadmap (stage 4 MVP, ~8–12 weeks)

S1 auth · S2 profile + hidden compatibility score · S3 QR check-in + ephemeral venue
session (the core) · S4 match + safety (block/report) · S5 limited chat + push ·
S6 tap-to-unlock (4-digit code first, NFC if time) + venue dashboard · buffer: harden.
Stage gate: 50 users can check in, match, and unlock unassisted.

## Conventions

- Keep endpoints small; validate input; return `{ code, message }` on errors.
- ES module imports (`import ... from`), not CommonJS.
- Don't add heavy dependencies without reason; the stack is intentionally minimal.
