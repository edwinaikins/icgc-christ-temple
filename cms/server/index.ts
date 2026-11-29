import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defaults } from '../../shared/defaults';
import { db, initDb, isSection, SECTIONS } from './db';
import { rateLimit, requireAdmin, requireAuth, signToken, type AuthedRequest, type AuthUser } from './auth';
import { notifyNewMessage } from './mail';

const app = express();
app.set('trust proxy', 1); // behind nginx
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

const PORT = Number(process.env.PORT) || 3100;
const UPLOADS_DIR = path.resolve(process.env.UPLOADS_DIR || './uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// CORS — the public website lives on another origin (e.g. Vercel).
// The admin dashboard is served from this server, so it's same-origin.
// ---------------------------------------------------------------------------
const allowed = (process.env.CORS_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && (allowed.includes(origin) || allowed.includes('*'))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

/** Wraps async handlers so thrown errors reach the error middleware. */
const h = (fn: (req: any, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) =>
  fn(req, res).catch(next);

const isEmail = (s: unknown): s is string => typeof s === 'string' && s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// ---------------------------------------------------------------------------
// Uploaded images — public, cached.
// ---------------------------------------------------------------------------
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '30d', immutable: true, fallthrough: false }));

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/health/db', h(async (_req, res) => { await db().query('SELECT 1'); res.json({ ok: true }); }));

// ---------------------------------------------------------------------------
// PUBLIC API (used by the website)
// ---------------------------------------------------------------------------
app.get('/api/site', h(async (_req, res) => {
  const { rows } = await db().query('SELECT section, data FROM cms_sections');
  const out: Record<string, unknown> = {};
  for (const r of rows) if (isSection(r.section)) out[r.section] = r.data;
  res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=300');
  res.json(out);
}));

app.post('/api/contact', rateLimit('contact', 5, 10 * 60e3), h(async (req, res) => {
  const b = req.body ?? {};
  if (b.website) return res.sendStatus(204); // honeypot: bots fill hidden fields
  const msg = {
    name: str(b.name, 120), email: str(b.email, 254), phone: str(b.phone, 40),
    subject: str(b.subject, 80) || 'General Enquiry', message: str(b.message, 5000),
  };
  if (!msg.name || !msg.message) return res.status(400).json({ error: 'Please fill in your name and message.' });
  if (!isEmail(msg.email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  await db().query('INSERT INTO contact_messages (name,email,phone,subject,message) VALUES ($1,$2,$3,$4,$5)',
    [msg.name, msg.email, msg.phone || null, msg.subject, msg.message]);
  notifyNewMessage(msg); // fire and forget
  res.sendStatus(204);
}));

app.post('/api/newsletter', rateLimit('newsletter', 5, 10 * 60e3), h(async (req, res) => {
  const email = str(req.body?.email, 254).toLowerCase();
  if (!isEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  await db().query('INSERT INTO newsletter_subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING', [email]);
  res.sendStatus(204);
}));

// ---------------------------------------------------------------------------
// AUTH
// ---------------------------------------------------------------------------
const publicUser = (r: any): AuthUser => ({ id: r.id, email: r.email, name: r.name, role: r.role });

app.post('/api/auth/login', rateLimit('login', 10, 15 * 60e3), h(async (req, res) => {
  const email = str(req.body?.email, 254).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const { rows } = await db().query('SELECT * FROM admin_users WHERE email = $1', [email]);
  const user = rows[0];
  // Always run bcrypt so response time doesn't reveal whether the email exists.
  const ok = await bcrypt.compare(password, user?.password_hash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv');
  if (!user || !ok) return res.status(401).json({ error: 'Incorrect email or password.' });
  await db().query('UPDATE admin_users SET last_login_at = now() WHERE id = $1', [user.id]);
  const u = publicUser(user);
  res.json({ token: signToken(u), user: u });
}));

app.get('/api/auth/me', requireAuth, (req, res) => res.json({ user: (req as AuthedRequest).user }));

app.post('/api/auth/change-password', requireAuth, h(async (req: AuthedRequest, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (typeof newPassword !== 'string' || newPassword.length < 10)
    return res.status(400).json({ error: 'New password must be at least 10 characters.' });
  const { rows } = await db().query('SELECT password_hash FROM admin_users WHERE id = $1', [req.user.id]);
  if (!rows[0] || !(await bcrypt.compare(String(currentPassword ?? ''), rows[0].password_hash)))
    return res.status(400).json({ error: 'Your current password is incorrect.' });
  await db().query('UPDATE admin_users SET password_hash = $1 WHERE id = $2', [await bcrypt.hash(newPassword, 12), req.user.id]);
  res.sendStatus(204);
}));

// ---------------------------------------------------------------------------
// ADMIN — everything below requires a signed-in user.
// ---------------------------------------------------------------------------
const admin = express.Router();
admin.use(requireAuth);

admin.get('/stats', h(async (_req, res) => {
  const [m, u, s, e] = await Promise.all([
    db().query('SELECT count(*)::int AS total, count(*) FILTER (WHERE NOT is_read)::int AS unread FROM contact_messages'),
    db().query('SELECT count(*)::int AS n FROM newsletter_subscribers'),
    db().query('SELECT max(updated_at) AS last FROM cms_sections'),
    db().query(`SELECT data FROM cms_sections WHERE section = 'events'`),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const events = (e.rows[0]?.data ?? []) as { date: string }[];
  res.json({
    messages: m.rows[0].total, unread: m.rows[0].unread, subscribers: u.rows[0].n,
    upcomingEvents: events.filter((x) => x.date >= today).length, lastUpdated: s.rows[0].last,
  });
}));

// --- Content sections ---
admin.get('/content', h(async (_req, res) => {
  const { rows } = await db().query('SELECT section, data, updated_at, updated_by FROM cms_sections');
  const content: Record<string, unknown> = {};
  const meta: Record<string, { updatedAt: string; updatedBy: string | null }> = {};
  for (const r of rows) if (isSection(r.section)) {
    content[r.section] = r.data;
    meta[r.section] = { updatedAt: r.updated_at, updatedBy: r.updated_by };
  }
  for (const s of SECTIONS) if (!(s in content)) content[s] = defaults[s];
  res.json({ content, meta });
}));

/** Checks a section's new value has the same shape as its default (array vs object, item objects). */
function validateSection(section: keyof typeof defaults, value: unknown): string | null {
  const base = defaults[section];
  if (Array.isArray(base)) {
    if (!Array.isArray(value)) return `"${section}" must be a list.`;
    if (value.some((v) => !v || typeof v !== 'object' || Array.isArray(v))) return `Every item in "${section}" must be an object.`;
    if (value.length > 200) return `"${section}" has too many items.`;
    return null;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return `"${section}" must be an object.`;
  return null;
}

admin.put('/content/:section', h(async (req: AuthedRequest, res) => {
  const { section } = req.params;
  if (!isSection(section)) return res.status(404).json({ error: 'Unknown section.' });
  const err = validateSection(section, req.body?.data);
  if (err) return res.status(400).json({ error: err });
  const { rows } = await db().query(
    `INSERT INTO cms_sections (section, data, updated_at, updated_by) VALUES ($1,$2,now(),$3)
     ON CONFLICT (section) DO UPDATE SET data = EXCLUDED.data, updated_at = now(), updated_by = EXCLUDED.updated_by
     RETURNING updated_at, updated_by`,
    [section, JSON.stringify(req.body.data), req.user.name],
  );
  res.json({ data: req.body.data, meta: { updatedAt: rows[0].updated_at, updatedBy: rows[0].updated_by } });
}));

admin.post('/content/:section/reset', h(async (req: AuthedRequest, res) => {
  const { section } = req.params;
  if (!isSection(section)) return res.status(404).json({ error: 'Unknown section.' });
  await db().query(`UPDATE cms_sections SET data = $2, updated_at = now(), updated_by = $3 WHERE section = $1`,
    [section, JSON.stringify(defaults[section]), `${req.user.name} (reset)`]);
  res.json({ data: defaults[section] });
}));

// --- Media uploads ---
const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      const dir = path.join(UPLOADS_DIR, new Date().toISOString().slice(0, 7)); // yyyy-mm
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (_req, file, cb) => {
      const base = path.parse(file.originalname).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'image';
      cb(null, `${base}-${crypto.randomBytes(4).toString('hex')}${IMAGE_TYPES[file.mimetype]}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024, files: 10 },
  // SVG is deliberately excluded: it can carry scripts.
  fileFilter: (_req, file, cb) => cb(null, file.mimetype in IMAGE_TYPES),
});

const toUrl = (abs: string) => '/uploads/' + path.relative(UPLOADS_DIR, abs).split(path.sep).join('/');

admin.post('/media', (req, res, next) => {
  upload.array('files', 10)(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Images must be under 8 MB.' : err.message });
    const files = (req.files as Express.Multer.File[]) ?? [];
    if (files.length === 0) return res.status(400).json({ error: 'Only JPG, PNG, WebP or GIF images can be uploaded.' });
    res.json({ files: files.map((f) => ({ url: toUrl(f.path), name: f.filename, size: f.size })) });
  });
});

admin.get('/media', h(async (_req, res) => {
  const out: { url: string; name: string; size: number; modified: string }[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(jpe?g|png|webp|gif)$/i.test(e.name)) {
        const st = fs.statSync(p);
        out.push({ url: toUrl(p), name: e.name, size: st.size, modified: st.mtime.toISOString() });
      }
    }
  };
  walk(UPLOADS_DIR);
  res.json({ files: out.sort((a, b) => b.modified.localeCompare(a.modified)) });
}));

admin.delete('/media', h(async (req, res) => {
  const url = String(req.query.url ?? '');
  const abs = path.resolve(UPLOADS_DIR, url.replace(/^\/uploads\//, ''));
  if (!url.startsWith('/uploads/') || !abs.startsWith(UPLOADS_DIR + path.sep)) return res.status(400).json({ error: 'Invalid file.' });
  fs.rmSync(abs, { force: true });
  res.sendStatus(204);
}));

// --- Contact messages ---
admin.get('/messages', h(async (_req, res) => {
  const { rows } = await db().query('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 500');
  res.json({ messages: rows });
}));
admin.patch('/messages/:id', h(async (req, res) => {
  await db().query('UPDATE contact_messages SET is_read = $2 WHERE id = $1', [Number(req.params.id), !!req.body?.isRead]);
  res.sendStatus(204);
}));
admin.delete('/messages/:id', h(async (req, res) => {
  await db().query('DELETE FROM contact_messages WHERE id = $1', [Number(req.params.id)]);
  res.sendStatus(204);
}));

// --- Newsletter subscribers ---
admin.get('/subscribers', h(async (_req, res) => {
  const { rows } = await db().query('SELECT * FROM newsletter_subscribers ORDER BY created_at DESC');
  res.json({ subscribers: rows });
}));
admin.get('/subscribers.csv', h(async (_req, res) => {
  const { rows } = await db().query('SELECT email, created_at FROM newsletter_subscribers ORDER BY created_at');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="christ-temple-subscribers.csv"');
  res.send('email,subscribed_at\n' + rows.map((r) => `${r.email},${new Date(r.created_at).toISOString()}`).join('\n'));
}));
admin.delete('/subscribers/:id', h(async (req, res) => {
  await db().query('DELETE FROM newsletter_subscribers WHERE id = $1', [Number(req.params.id)]);
  res.sendStatus(204);
}));

// --- Admin users (administrators only) ---
admin.get('/users', requireAdmin, h(async (_req, res) => {
  const { rows } = await db().query('SELECT id, email, name, role, created_at, last_login_at FROM admin_users ORDER BY created_at');
  res.json({ users: rows });
}));
admin.post('/users', requireAdmin, h(async (req, res) => {
  const email = str(req.body?.email, 254).toLowerCase();
  const name = str(req.body?.name, 120);
  const role = req.body?.role === 'admin' ? 'admin' : 'editor';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!isEmail(email) || !name) return res.status(400).json({ error: 'Name and a valid email are required.' });
  if (password.length < 10) return res.status(400).json({ error: 'Password must be at least 10 characters.' });
  try {
    const { rows } = await db().query(
      'INSERT INTO admin_users (email,name,password_hash,role) VALUES ($1,$2,$3,$4) RETURNING id, email, name, role, created_at, last_login_at',
      [email, name, await bcrypt.hash(password, 12), role]);
    res.status(201).json({ user: rows[0] });
  } catch (e: any) {
    if (e.code === '23505') return res.status(409).json({ error: 'A user with that email already exists.' });
    throw e;
  }
}));
admin.patch('/users/:id', requireAdmin, h(async (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id && req.body?.role && req.body.role !== 'admin') return res.status(400).json({ error: 'You can’t remove your own admin role.' });
  if (req.body?.role) await db().query('UPDATE admin_users SET role = $2 WHERE id = $1', [id, req.body.role === 'admin' ? 'admin' : 'editor']);
  if (req.body?.password) {
    if (String(req.body.password).length < 10) return res.status(400).json({ error: 'Password must be at least 10 characters.' });
    await db().query('UPDATE admin_users SET password_hash = $2 WHERE id = $1', [id, await bcrypt.hash(String(req.body.password), 12)]);
  }
  res.sendStatus(204);
}));
admin.delete('/users/:id', requireAdmin, h(async (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: 'You can’t delete your own account.' });
  await db().query('DELETE FROM admin_users WHERE id = $1', [id]);
  res.sendStatus(204);
}));

app.use('/api/admin', admin);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

// ---------------------------------------------------------------------------
// Admin dashboard (built SPA) — served at the root of this server.
// ---------------------------------------------------------------------------
const ADMIN_DIR = path.join(process.cwd(), 'dist', 'admin');
if (fs.existsSync(ADMIN_DIR)) {
  app.use(express.static(ADMIN_DIR, { index: false, maxAge: '1h' }));
  app.get('*', (_req, res) => res.sendFile(path.join(ADMIN_DIR, 'index.html')));
} else {
  app.get('/', (_req, res) => res.type('text').send('ICGC Christ Temple CMS API is running. Admin dashboard not built — run `npm run build`, or use `npm run dev` for development.'));
}

// ---------------------------------------------------------------------------
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'That content is too large to save.' });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
  console.error('[api] error:', err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

initDb()
  .then(() => app.listen(PORT, process.env.HOST || '127.0.0.1', () => console.log(`[cms] listening on port ${PORT}`)))
  .catch((err) => { console.error('[cms] failed to start:', err); process.exit(1); });
