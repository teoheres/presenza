import pg from 'pg';

const { Pool } = pg;

// DATABASE_URL comes from your hosted Postgres (Supabase or Neon).
// Hosted providers require SSL; a local Postgres does not.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('localhost')
    ? false
    : { rejectUnauthorized: false },
});

// Minimal connectivity check used by the health endpoint.
// Proves the API can actually reach the database.
export async function pingDb() {
  const result = await pool.query('SELECT 1 AS ok');
  return result.rows[0]?.ok === 1;
}
