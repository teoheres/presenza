import { mkdir, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

// Pluggable photo storage. In development this just writes to a local
// ./uploads folder (served statically by server.js) — no external account
// needed to build/test against. Swap these two functions for Supabase
// Storage / S3 later; nothing else in the app touches the filesystem.
export async function savePhoto(userId, buffer, ext) {
  await mkdir(UPLOAD_DIR, { recursive: true });
  const filename = `${userId}-${crypto.randomUUID()}${ext}`;
  await writeFile(path.join(UPLOAD_DIR, filename), buffer);
  return `/uploads/${filename}`;
}

export async function deletePhoto(url) {
  const filename = path.basename(url);
  await unlink(path.join(UPLOAD_DIR, filename)).catch(() => {});
}
