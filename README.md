# Presenza

> Meet the people who are actually there.

Presenza is a location-based social app for meeting people at the same venue, in the moment. Instead of endless swiping on people who could be anywhere, you connect with others who are verifiably present at the same place, right now — then take the conversation into real life.

**Status:** early-stage MVP, in active development. Bucharest-first launch.

> _"Presenza" is a working title. Trademark and availability checks are pending before public launch._

---

## Tech stack

| Layer | Choice |
|---|---|
| Mobile | React Native (Expo) |
| Backend | Node.js + Express |
| Database | PostgreSQL (hosted — Supabase / Neon) |
| Realtime | WebSockets |
| Push | FCM / APNs |

---

## Repository structure

```
presenza/
├── presenza-api/        Backend API (Express + Postgres)
│   ├── src/
│   │   ├── server.js     App + route wiring
│   │   ├── db.js         Postgres pool + health ping
│   │   └── routes/       API route handlers
│   └── package.json
└── presenza-app/        Mobile app (Expo / React Native)
    ├── App.js
    └── src/
        └── api.js        API client
```

---

## Getting started

### Prerequisites

- Node.js 20+
- A hosted Postgres database (Supabase or Neon)
- Expo Go app on your phone, or Xcode (iOS Simulator) / Android Studio

### Backend

```bash
cd presenza-api
npm install
cp .env.example .env      # then add your DATABASE_URL
npm run dev
```

Verify it's up: open http://localhost:4000/v1/health — you should see `{ "status": "ok", "db": true }`.

### Mobile

```bash
cd presenza-app
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `i` for the iOS Simulator.

> **Note:** on a physical phone, `localhost` won't reach your computer. In `src/api.js`, set `API_URL` to your machine's LAN IP (e.g. `http://192.168.1.20:4000/v1`) and make sure both devices are on the same Wi-Fi.

---

## Environment variables

Backend (`presenza-api/.env`):

| Variable | Description |
|---|---|
| `PORT` | API port (default `4000`) |
| `DATABASE_URL` | Postgres connection URI (use the pooler string, port `6543`) |

---

## Roadmap

- [x] Project scaffold — API, database, mobile app talking end to end
- [ ] Auth — phone OTP + 18+ age gate
- [ ] Profiles + compatibility
- [ ] Venue check-in sessions
- [ ] Matching + safety (block / report)
- [ ] Limited chat
- [ ] In-person confirmation
- [ ] Venue admin dashboard
- [ ] Closed pilot

---

## License

Proprietary — all rights reserved. This code is not licensed for reuse or redistribution.
