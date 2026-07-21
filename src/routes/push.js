import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const PLATFORMS = ['ios', 'android'];

// POST /v1/push/register  { token, platform }  (requires access token)
router.post('/register', requireAuth, async (req, res) => {
  const { token, platform } = req.body || {};
  if (typeof token !== 'string' || !token.trim()) {
    return res.status(400).json({ code: 'invalid_token', message: 'A push token is required.' });
  }
  if (!PLATFORMS.includes(platform)) {
    return res.status(400).json({ code: 'invalid_platform', message: 'platform must be "ios" or "android".' });
  }

  await pool.query(
    `INSERT INTO push_tokens (user_id, token, platform)
     VALUES ($1, $2, $3)
     ON CONFLICT (token) DO UPDATE
       SET user_id = $1, platform = $3, updated_at = now()`,
    [req.userId, token.trim(), platform],
  );

  res.json({ ok: true });
});

export default router;
