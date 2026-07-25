import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const MAX_NAME_LEN = 50;
const MAX_TAG_LEN = 30;
const MAX_TAGS = 10;

// GET /v1/me — the current user's own profile. Protected.
router.get('/', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, phone, first_name, last_name, avatar_url,
            birth_date, age_verified, interest_tags, created_at
     FROM users WHERE id = $1`,
    [req.userId],
  );
  if (!rows[0]) {
    return res.status(404).json({ code: 'no_user', message: 'User not found' });
  }
  res.json({ user: rows[0] });
});

function validName(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_NAME_LEN) return null;
  return trimmed;
}

function validTags(value) {
  if (!Array.isArray(value)) return null;
  const seen = new Set();
  for (const tag of value) {
    if (typeof tag !== 'string') return null;
    const trimmed = tag.trim();
    if (!trimmed || trimmed.length > MAX_TAG_LEN) return null;
    seen.add(trimmed);
  }
  if (seen.size > MAX_TAGS) return null;
  return [...seen];
}

// PATCH /v1/me  { first_name?, last_name?, interest_tags? }  (requires access token)
// Partial update — only recognized fields present in the body are changed.
router.patch('/', requireAuth, async (req, res) => {
  const body = req.body || {};
  const sets = [];
  const values = [];

  if (body.first_name !== undefined) {
    const name = validName(body.first_name);
    if (!name) {
      return res.status(400).json({ code: 'invalid_name', message: 'first_name must be 1–50 characters.' });
    }
    values.push(name);
    sets.push(`first_name = $${values.length}`);
  }
  if (body.last_name !== undefined) {
    const name = validName(body.last_name);
    if (!name) {
      return res.status(400).json({ code: 'invalid_name', message: 'last_name must be 1–50 characters.' });
    }
    values.push(name);
    sets.push(`last_name = $${values.length}`);
  }
  if (body.interest_tags !== undefined) {
    const tags = validTags(body.interest_tags);
    if (!tags) {
      return res.status(400).json({
        code: 'invalid_tags',
        message: `interest_tags must be an array of up to ${MAX_TAGS} non-empty strings, each ≤ ${MAX_TAG_LEN} characters.`,
      });
    }
    values.push(tags);
    sets.push(`interest_tags = $${values.length}`);
  }

  if (!sets.length) {
    return res.status(400).json({ code: 'no_fields', message: 'Provide at least one field to update.' });
  }

  values.push(req.userId);
  const { rows } = await pool.query(
    `UPDATE users SET ${sets.join(', ')}, updated_at = now()
     WHERE id = $${values.length}
     RETURNING id, phone, first_name, last_name, avatar_url,
               birth_date, age_verified, interest_tags, created_at`,
    values,
  );
  if (!rows[0]) {
    return res.status(404).json({ code: 'no_user', message: 'User not found' });
  }
  res.json({ user: rows[0] });
});

export default router;