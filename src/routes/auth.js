import { Router } from 'express';
import { pool } from '../db.js';
import {
  generateCode,
  hashCode,
  codeMatches,
  sendSms,
  OTP_TTL_MINUTES,
  OTP_MAX_ATTEMPTS,
} from '../otp.js';
import { signAccessToken, signRefreshToken, verifyToken } from '../tokens.js';
import { requireAuth } from '../middleware/auth.js';
import { parseBirthDate, calculateAge } from '../age.js';

const router = Router();
const MIN_AGE = 18;

// Very loose E.164 check: a "+" and 8–15 digits. Good enough for MVP.
const PHONE_RE = /^\+[1-9]\d{7,14}$/;

// Simple in-memory rate limit: max 3 requests per phone per 10 minutes.
// Fine for dev. Move this to Redis before you have real traffic.
const recentRequests = new Map(); // phone -> [timestamps]
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 3;

function rateLimited(phone) {
  const now = Date.now();
  const hits = (recentRequests.get(phone) || []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recentRequests.set(phone, hits);
  return hits.length > MAX_PER_WINDOW;
}

// POST /v1/auth/otp/request  { phone }
router.post('/otp/request', async (req, res) => {
  const { phone } = req.body || {};
  if (!phone || !PHONE_RE.test(phone)) {
    return res.status(400).json({ code: 'invalid_phone', message: 'Use E.164 format, e.g. +40712345678' });
  }
  if (rateLimited(phone)) {
    return res.status(429).json({ code: 'rate_limited', message: 'Too many requests. Try again later.' });
  }

  const code = generateCode();
  const codeHash = hashCode(phone, code);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

  await pool.query(
    `INSERT INTO phone_otps (phone, code_hash, expires_at) VALUES ($1, $2, $3)`,
    [phone, codeHash, expiresAt],
  );

  await sendSms(phone, code);

  // Never return the code in the response.
  res.json({ ok: true, expires_in: OTP_TTL_MINUTES * 60 });
});

// POST /v1/auth/otp/verify  { phone, code }
router.post('/otp/verify', async (req, res) => {
  const { phone, code } = req.body || {};
  if (!phone || !code) {
    return res.status(400).json({ code: 'missing_fields', message: 'phone and code are required' });
  }

  // Latest unconsumed code for this phone.
  const { rows } = await pool.query(
    `SELECT * FROM phone_otps
     WHERE phone = $1 AND consumed = FALSE
     ORDER BY created_at DESC
     LIMIT 1`,
    [phone],
  );
  const otp = rows[0];

  if (!otp) {
    return res.status(400).json({ code: 'no_code', message: 'Request a new code.' });
  }
  if (new Date(otp.expires_at) < new Date()) {
    return res.status(400).json({ code: 'expired', message: 'Code expired. Request a new one.' });
  }
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    return res.status(400).json({ code: 'too_many_attempts', message: 'Too many tries. Request a new code.' });
  }

  if (!codeMatches(phone, code, otp.code_hash)) {
    await pool.query(`UPDATE phone_otps SET attempts = attempts + 1 WHERE id = $1`, [otp.id]);
    return res.status(400).json({ code: 'wrong_code', message: 'Incorrect code.' });
  }

  // Success — burn the code so it can't be reused.
  await pool.query(`UPDATE phone_otps SET consumed = TRUE WHERE id = $1`, [otp.id]);

  // Find or create the user by phone.
  const existing = await pool.query(`SELECT id FROM users WHERE phone = $1`, [phone]);
  let userId;
  let isNewUser;
  if (existing.rows[0]) {
    userId = existing.rows[0].id;
    isNewUser = false;
  } else {
    const created = await pool.query(
      `INSERT INTO users (phone) VALUES ($1) RETURNING id`,
      [phone],
    );
    userId = created.rows[0].id;
    isNewUser = true;
  }

  res.json({
    access_token: signAccessToken(userId),
    refresh_token: signRefreshToken(userId),
    is_new_user: isNewUser,
  });
});

// POST /v1/auth/age-gate  { birth_date: 'YYYY-MM-DD' }  (requires access token)
// Sits between phone verification and profile creation for new users.
router.post('/age-gate', requireAuth, async (req, res) => {
  const { birth_date } = req.body || {};
  const birthDate = parseBirthDate(birth_date);
  if (!birthDate || birthDate > new Date()) {
    return res.status(400).json({ code: 'invalid_birth_date', message: 'Provide a valid date of birth (YYYY-MM-DD).' });
  }

  const age = calculateAge(birthDate);
  if (age < MIN_AGE) {
    // Underage: block politely and don't persist the birth date.
    return res.status(403).json({ code: 'underage', message: 'You must be 18 or older to use Presenza.' });
  }

  await pool.query(
    `UPDATE users SET birth_date = $1, age_verified = TRUE, updated_at = now() WHERE id = $2`,
    [birth_date, req.userId],
  );

  res.json({ ok: true, age_verified: true });
});

// POST /v1/auth/refresh  { refresh_token }
router.post('/refresh', async (req, res) => {
  const { refresh_token } = req.body || {};
  if (!refresh_token) {
    return res.status(400).json({ code: 'missing_token', message: 'refresh_token is required' });
  }

  let payload;
  try {
    payload = verifyToken(refresh_token);
  } catch {
    return res.status(401).json({ code: 'invalid_token', message: 'Refresh token invalid or expired' });
  }
  if (payload.type !== 'refresh') {
    return res.status(401).json({ code: 'wrong_token_type', message: 'Not a refresh token' });
  }

  // Confirm the user still exists before minting a fresh access token.
  const { rows } = await pool.query('SELECT id FROM users WHERE id = $1', [payload.sub]);
  if (!rows[0]) {
    return res.status(401).json({ code: 'no_user', message: 'User not found' });
  }

  res.json({ access_token: signAccessToken(payload.sub) });
});
export default router;
