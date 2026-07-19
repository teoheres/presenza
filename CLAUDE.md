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
| Mobile | React Native (Expo), blank template, JS |
| Backend | Node.js + Express, ES modules (`"type": "module"`) |
| Database | PostgreSQL, hosted on Supabase (pooler URI, port 6543) |
| Auth tokens | JWT (`jsonwebtoken`) |
| Realtime (later) | WebSockets |
| Push (later) | FCM / APNs |

Developer is on an M3 MacBook Air. Node 20+.

## Repo layout

This is the **backend** repo (`presenza-api`). The mobile app lives separately in `presenza`.

```
presenza-api/
├── migrations/
│   └── 001_users_and_otp.sql   users + phone_otps tables
├── src/
│   ├── server.js               Express app, mounts /v1/health and /v1/auth
│   ├── db.js                   pg Pool + pingDb()
│   ├── otp.js                  code gen/hash, dev SMS stub (logs to console)
│   ├── tokens.js               JWT access/refresh helpers
│   ├── migrate.js              runs migrations/*.sql in order
│   └── routes/
│       ├── health.js           GET /v1/health
│       └── auth.js             POST /v1/auth/otp/request, /otp/verify
├── .env.example
└── package.json                scripts: dev, start, migrate
```

## Current state — what's done

Sprint 1 (foundation + auth) is partly done:

- [x] Scaffold: app ↔ API ↔ DB verified end to end via `/v1/health`
- [x] `users` and `phone_otps` tables (migration 001)
- [x] OTP request + verify endpoints, returning JWT access/refresh + `is_new_user`
- [x] **18+ age gate** — `POST /v1/auth/age-gate` (requires access token), server-side age calc, sets `birth_date`/`age_verified`
- [ ] Push token registration
- [ ] Mobile phone-entry / OTP screens (mobile app still shows the health check)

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

Note: self-declared DOB is an age *gate*, not verified age. Stronger verification and
a GDPR/legal review are needed before public launch — that's a legal task, not code.

## Next task — push token registration

New sprint-1 item: after auth (and the age gate), register the device's push
token (FCM/APNs) against the user so sprint 5 push notifications have somewhere
to send to. Mobile phone-entry/OTP/age-gate screens are still outstanding too
(mobile app still shows the health check).

## Roadmap (stage 4 MVP, ~8–12 weeks)

S1 auth · S2 profile + hidden compatibility score · S3 QR check-in + ephemeral venue
session (the core) · S4 match + safety (block/report) · S5 limited chat + push ·
S6 tap-to-unlock (4-digit code first, NFC if time) + venue dashboard · buffer: harden.
Stage gate: 50 users can check in, match, and unlock unassisted.

## Conventions

- Keep endpoints small; validate input; return `{ code, message }` on errors.
- ES module imports (`import ... from`), not CommonJS.
- Don't add heavy dependencies without reason; the stack is intentionally minimal.
