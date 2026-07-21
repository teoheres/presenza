import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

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

export default router;