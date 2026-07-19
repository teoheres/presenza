# Presenza API — sprint 1 scaffold

Minimal Express + Postgres backend. The only job of this scaffold is to prove
the stack is wired together: the API runs and can reach the database.

## Run it

```bash
npm install
cp .env.example .env      # then paste your DATABASE_URL into .env
npm run dev
```

Then open http://localhost:4000/v1/health

Expected response:

```json
{ "status": "ok", "db": true }
```

If you see `"db": false` or a 503, your `DATABASE_URL` is wrong or the database
is unreachable — fix that before moving on.

## Structure

```
presenza-api/
├── package.json
├── .env.example
└── src/
    ├── server.js        Express app + route wiring
    ├── db.js            Postgres pool + pingDb()
    └── routes/
        └── health.js    GET /v1/health
```

## Next (sprint 1, after the scaffold)

- Add a `users` table migration
- Add the OTP request/verify endpoints
- Add the 18+ date-of-birth gate (age computed server-side)
