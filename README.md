# Presenza

> Meet the people who are actually there.

Presenza is a location-based social app for meeting people at the same venue, in the
moment. Instead of endless swiping on people who could be anywhere, you connect with
others who are verifiably present at the same place, right now — then take the
conversation into real life.

**Status:** early-stage MVP, in active development. Bucharest-first launch, 18+ only.

> _"Presenza" is a working title. Trademark and availability checks are pending before public launch._

This is a **monorepo**: the backend API lives at the repo root, the mobile app lives
under [`mobile/`](mobile/).

---

## Tech stack

| Layer | Choice |
|---|---|
| Mobile | React Native (Expo), JS |
| Backend | Node.js + Express, ES modules |
| Database | PostgreSQL (hosted — Supabase; pooler URI, port `6543`) |
| Auth | Phone OTP + JWT (access/refresh) |
| Realtime (later) | WebSockets |
| Push | Expo push tokens (relayed to FCM/APNs) |

---

## Getting started

### Prerequisites

- Node.js 20+
- A Postgres database — hosted (Supabase) for real use, or a local instance for dev
- Expo Go app on your phone, or Xcode (iOS Simulator) / Android Studio, for the mobile app

### Backend

```bash
npm install
cp .env.example .env      # then set DATABASE_URL and JWT_SECRET
npm run migrate           # applies migrations/*.sql
npm run dev
```

Verify it's up: open http://localhost:4000/v1/health — you should see
`{ "status": "ok", "db": true }`.

### Mobile

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `i` for the iOS Simulator. The app finds the
backend's LAN IP automatically (via Expo's dev-server host), so no manual config is
needed on a physical device — set `EXPO_PUBLIC_API_URL` only if you need to point at a
non-local API.

---

## API

All endpoints are versioned under `/v1`.

| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /v1/health` | — | API + DB connectivity check |
| `POST /v1/auth/otp/request` | — | Send a one-time SMS code to a phone number |
| `POST /v1/auth/otp/verify` | — | Verify the code; returns access/refresh JWTs |
| `POST /v1/auth/age-gate` | access token | Submit birth date; enforces 18+ |
| `POST /v1/auth/refresh` | — (body: refresh token) | Exchange a refresh token for a fresh access token |
| `GET /v1/me` | access token | The authenticated user's own profile |
| `PATCH /v1/me` | access token | Edit `first_name`/`last_name`/`interest_tags` (partial update) |
| `GET /v1/photos` | access token | List the current user's photos |
| `POST /v1/photos` | access token | Upload a photo (`multipart/form-data`, field `photo`; max 6) |
| `DELETE /v1/photos/:id` | access token | Delete one of your own photos |
| `POST /v1/push/register` | access token | Register a device's push token |

In development, OTP codes are printed to the server console instead of sent via SMS
(see `src/otp.js`).

---

## Environment variables

Backend (`.env`, see `.env.example`):

| Variable | Description |
|---|---|
| `PORT` | API port (default `4000`) |
| `DATABASE_URL` | Postgres connection URI |
| `JWT_SECRET` | Signs/verifies access and refresh tokens |

---

## Roadmap

- [x] Project scaffold — API, database, mobile app talking end to end
- [x] Auth — phone OTP, JWT sessions, 18+ age gate, mobile onboarding screens, push token registration
- [ ] Profiles + hidden compatibility score
- [ ] Venue check-in sessions (QR, ephemeral presence)
- [ ] Matching + safety (block / report)
- [ ] Limited chat
- [ ] In-person confirmation (tap-to-unlock)
- [ ] Venue admin dashboard
- [ ] Closed pilot

---

## License

Proprietary — all rights reserved. This code is not licensed for reuse or redistribution.
