import { Router } from 'express';
import multer from 'multer';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { savePhoto, deletePhoto } from '../storage.js';

const router = Router();
const MAX_PHOTOS = 6;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const uploadSingle = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
}).single('photo');

// Wraps multer's callback style so upload errors come back as our usual
// { code, message } JSON instead of a generic Express error page.
function upload(req, res, next) {
  uploadSingle(req, res, (err) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ code: 'file_too_large', message: 'Photo must be 5MB or smaller.' });
    }
    if (err) {
      return res.status(400).json({ code: 'upload_failed', message: 'Could not process the upload.' });
    }
    next();
  });
}

// GET /v1/photos — the current user's photos, in order.
router.get('/', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, url, position, created_at FROM photos WHERE user_id = $1 ORDER BY position',
    [req.userId],
  );
  res.json({ photos: rows });
});

// POST /v1/photos  multipart/form-data, field "photo"  (requires access token)
router.post('/', requireAuth, upload, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ code: 'no_file', message: 'A photo file is required (field name "photo").' });
  }
  const ext = ALLOWED_MIME[req.file.mimetype];
  if (!ext) {
    return res.status(400).json({ code: 'invalid_file_type', message: 'Only JPEG, PNG, or WEBP images are allowed.' });
  }

  const { rows: countRows } = await pool.query(
    'SELECT COUNT(*)::int AS count FROM photos WHERE user_id = $1',
    [req.userId],
  );
  if (countRows[0].count >= MAX_PHOTOS) {
    return res.status(400).json({ code: 'max_photos_reached', message: `You can have at most ${MAX_PHOTOS} photos.` });
  }

  const url = await savePhoto(req.userId, req.file.buffer, ext);

  const { rows } = await pool.query(
    `INSERT INTO photos (user_id, url, position)
     SELECT $1, $2, COALESCE(MAX(position) + 1, 0) FROM photos WHERE user_id = $1
     RETURNING id, url, position, created_at`,
    [req.userId, url],
  );

  res.status(201).json({ photo: rows[0] });
});

// DELETE /v1/photos/:id  (requires access token; only your own photos)
router.delete('/:id', requireAuth, async (req, res) => {
  if (!UUID_RE.test(req.params.id)) {
    return res.status(404).json({ code: 'not_found', message: 'Photo not found.' });
  }

  const { rows } = await pool.query(
    'DELETE FROM photos WHERE id = $1 AND user_id = $2 RETURNING url',
    [req.params.id, req.userId],
  );
  if (!rows[0]) {
    return res.status(404).json({ code: 'not_found', message: 'Photo not found.' });
  }

  await deletePhoto(rows[0].url);
  res.json({ ok: true });
});

export default router;
