import { Router } from 'express';
import { pingDb } from '../db.js';

const router = Router();

// GET /v1/health
// Returns ok when the API is up, and whether it can reach the database.
// This single endpoint is what proves your whole stack is wired together.
router.get('/', async (req, res) => {
  try {
    const db = await pingDb();
    res.json({ status: 'ok', db });
  } catch (err) {
    res.status(503).json({ status: 'degraded', db: false, error: 'db_unreachable' });
  }
});

export default router;
