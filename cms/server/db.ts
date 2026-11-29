import pg from 'pg';
import bcrypt from 'bcryptjs';
import { defaults } from '../../shared/defaults';

const { Pool } = pg;

/**
 * Same approach as De Elites: build the pool config from DATABASE_URL by hand
 * so extra provider params (channel_binding=…) don't trip the driver, and
 * force TLS for anything that isn't local.
 */
function poolConfig(databaseUrl: string): pg.PoolConfig {
  const url = new URL(databaseUrl);
  const isLocal = ['localhost', '127.0.0.1', '::1'].includes(url.hostname);
  return {
    host: url.hostname,
    port: url.port ? Number(url.port) : 5432,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, '') || 'postgres',
    ssl: isLocal || url.searchParams.get('sslmode') === 'disable' ? undefined : { rejectUnauthorized: false },
    max: 10,
  };
}

let pool: pg.Pool | null = null;
export function db(): pg.Pool {
  if (pool) return pool;
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set.');
  pool = new Pool(poolConfig(process.env.DATABASE_URL));
  pool.on('error', (err) => console.error('[db] pool error:', err));
  return pool;
}

/** The content sections the CMS manages — one per top-level key of SiteContent. */
export const SECTIONS = Object.keys(defaults) as (keyof typeof defaults)[];
export type Section = (typeof SECTIONS)[number];
export const isSection = (s: string): s is Section => (SECTIONS as string[]).includes(s);

export async function initDb() {
  const q = db();
  await q.query(`
    CREATE TABLE IF NOT EXISTS cms_sections (
      section    TEXT PRIMARY KEY,
      data       JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_by TEXT
    );
    CREATE TABLE IF NOT EXISTS admin_users (
      id            SERIAL PRIMARY KEY,
      email         TEXT UNIQUE NOT NULL,
      name          TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('admin','editor')),
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
      last_login_at TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS contact_messages (
      id         SERIAL PRIMARY KEY,
      name       TEXT NOT NULL,
      email      TEXT NOT NULL,
      phone      TEXT,
      subject    TEXT NOT NULL,
      message    TEXT NOT NULL,
      is_read    BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id         SERIAL PRIMARY KEY,
      email      TEXT UNIQUE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  // Seed any missing section with the built-in defaults (never overwrites).
  for (const s of SECTIONS) {
    await q.query(
      `INSERT INTO cms_sections (section, data, updated_by) VALUES ($1, $2, 'seed') ON CONFLICT (section) DO NOTHING`,
      [s, JSON.stringify(defaults[s])],
    );
  }

  // First boot: create the initial admin from env, if no users exist.
  const { rows } = await q.query('SELECT count(*)::int AS n FROM admin_users');
  if (rows[0].n === 0) {
    const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
    if (ADMIN_EMAIL && ADMIN_PASSWORD) {
      await q.query('INSERT INTO admin_users (email, name, password_hash, role) VALUES ($1,$2,$3,$4)', [
        ADMIN_EMAIL.toLowerCase().trim(), ADMIN_NAME || 'Administrator', await bcrypt.hash(ADMIN_PASSWORD, 12), 'admin',
      ]);
      console.log(`[db] created first admin user ${ADMIN_EMAIL}`);
    } else {
      console.warn('[db] no admin users exist — set ADMIN_EMAIL and ADMIN_PASSWORD, or run `npm run create-admin`.');
    }
  }
}
