-- Presenza — sprint 1 auth schema
-- Safe to run more than once (uses IF NOT EXISTS).

-- gen_random_uuid() lives in pgcrypto (already available on Supabase/Neon).
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Users. Only phone is required at signup; the rest is filled during onboarding.
CREATE TABLE IF NOT EXISTS users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone          TEXT UNIQUE NOT NULL,
  first_name     TEXT,
  last_name      TEXT,
  avatar_url     TEXT,
  birth_date     DATE,                 -- set at the 18+ gate (next step)
  age_verified   BOOLEAN NOT NULL DEFAULT FALSE,
  interest_tags  TEXT[] NOT NULL DEFAULT '{}',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One-time codes. We store only a HASH of the code, never the code itself.
CREATE TABLE IF NOT EXISTS phone_otps (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone       TEXT NOT NULL,
  code_hash   TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  attempts    INT NOT NULL DEFAULT 0,
  consumed    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Fast lookup of the latest active code for a phone number.
CREATE INDEX IF NOT EXISTS idx_phone_otps_phone_created
  ON phone_otps (phone, created_at DESC);
