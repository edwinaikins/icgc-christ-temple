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
    // Serverless functions each hold their own pool, so keep it small there.
    max: process.env.VERCEL ? 2 : 10,
    idleTimeoutMillis: 10_000,
  };
}

let pool: pg.Pool | null = null;
export function db(): pg.Pool {
  if (pool) return pool;
  // Vercel's Neon/Postgres integrations expose POSTGRES_URL; accept either.
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error('DATABASE_URL (or POSTGRES_URL) is not set.');
  pool = new Pool(poolConfig(url));
  pool.on('error', (err) => console.error('[db] pool error:', err));
  return pool;
}

/** The content sections the CMS manages — one per top-level key of SiteContent. */
export const SECTIONS = Object.keys(defaults) as (keyof typeof defaults)[];
export type Section = (typeof SECTIONS)[number];
export const isSection = (s: string): s is Section => (SECTIONS as string[]).includes(s);

let ready: Promise<void> | null = null;
/** Runs setup once per process/instance; later calls reuse the same promise. */
export function ensureDb() {
  ready ??= initDb().catch((err) => { ready = null; throw err; });
  return ready;
}

async function initDb() {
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
    CREATE TABLE IF NOT EXISTS event_rsvps (
      id         SERIAL PRIMARY KEY,
      event_id   TEXT NOT NULL,
      name       TEXT NOT NULL,
      phone      TEXT NOT NULL,
      email      TEXT,
      attendees  INT  NOT NULL DEFAULT 1 CHECK (attendees BETWEEN 1 AND 50),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS event_rsvps_event ON event_rsvps (event_id);
    CREATE TABLE IF NOT EXISTS connect_cards (
      id           SERIAL PRIMARY KEY,
      name         TEXT NOT NULL,
      phone        TEXT,
      residence    TEXT,
      email        TEXT,
      gender       TEXT NOT NULL,
      age_group    TEXT NOT NULL,
      heard_via    TEXT NOT NULL,
      intention    TEXT NOT NULL,
      contact_pref TEXT NOT NULL,
      followed_up  BOOLEAN NOT NULL DEFAULT false,
      notes        TEXT,
      created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS testimonies (
      id         SERIAL PRIMARY KEY,
      testimony  TEXT NOT NULL,
      name       TEXT,
      contact    TEXT,
      reviewed   BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS prayer_requests (
      id             SERIAL PRIMARY KEY,
      first_name     TEXT NOT NULL,
      last_name      TEXT NOT NULL,
      phone          TEXT,
      email          TEXT NOT NULL,
      request        TEXT NOT NULL,
      for_loved_one  BOOLEAN NOT NULL DEFAULT false,
      loved_one_name TEXT,
      wants_contact  BOOLEAN NOT NULL DEFAULT false,
      prayed         BOOLEAN NOT NULL DEFAULT false,
      notes          TEXT,
      created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT NOT NULL,
      at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS rate_limits_key_at ON rate_limits (key, at);
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id         SERIAL PRIMARY KEY,
      email      TEXT UNIQUE NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  // Seed any missing section with the built-in defaults (never overwrites).
  await q.query(
    `INSERT INTO cms_sections (section, data, updated_by)
     SELECT key, value, 'seed' FROM jsonb_each($1::jsonb)
     ON CONFLICT (section) DO NOTHING`,
    [JSON.stringify(defaults)],
  );

  // One-time switch from the old external "Let's Connect" form to the built-in card.
  // Only rewrites links that still point at the old form; anything you've changed is left alone.
  await q.query(`
    UPDATE cms_sections SET data = jsonb_set(data, '{connectUrl}', '"/connect"')
    WHERE section = 'settings' AND data->>'connectUrl' LIKE '%ct.centralgospel.com/letsconnect%';
    UPDATE cms_sections SET data = (
      SELECT jsonb_agg(CASE WHEN r->>'url' LIKE '%ct.centralgospel.com/letsconnect%' THEN jsonb_set(r, '{url}', '"/connect"') ELSE r END)
      FROM jsonb_array_elements(data) r)
    WHERE section = 'resources' AND data::text LIKE '%ct.centralgospel.com/letsconnect%';
  `);
  // Same for the old external testimony form → built-in /testimony.
  await q.query(`
    UPDATE cms_sections SET data = (
      SELECT jsonb_agg(CASE WHEN r->>'url' LIKE '%ct.centralgospel.com/testimony%' THEN jsonb_set(r, '{url}', '"/testimony"') ELSE r END)
      FROM jsonb_array_elements(data) r)
    WHERE section = 'resources' AND data::text LIKE '%ct.centralgospel.com/testimony%';
  `);
  // And the old prayer request page → built-in /prayer.
  await q.query(`
    UPDATE cms_sections SET data = (
      SELECT jsonb_agg(CASE WHEN r->>'url' LIKE '%ct.centralgospel.com/prayer-request%' THEN jsonb_set(r, '{url}', '"/prayer"') ELSE r END)
      FROM jsonb_array_elements(data) r)
    WHERE section = 'resources' AND data::text LIKE '%ct.centralgospel.com/prayer-request%';
  `);

  // Add the church's Google Maps location to contact details saved before maps existed.
  await q.query(`
    UPDATE cms_sections SET data = data || jsonb_build_object(
      'mapUrl', 'https://maps.app.goo.gl/3qBQ7CWEHuudDXrW7',
      'mapPlace', 'Vange Primary School & Nursery, London Rd, Basildon SS16 4QA')
    WHERE section = 'contact' AND NOT data ? 'mapUrl';
  `);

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
