-- Presenza — profile photos
-- Safe to run more than once (uses IF NOT EXISTS).

-- Multiple photos per user, ordered by position. Not a users column/array —
-- a dating-adjacent profile needs a gallery, not just one avatar.
CREATE TABLE IF NOT EXISTS photos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  url         TEXT NOT NULL,
  position    INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_photos_user_id ON photos (user_id, position);
