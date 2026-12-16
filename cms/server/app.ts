import express, { type NextFunction, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { defaults } from '../../shared/defaults';
import { db, ensureDb, isSection, SECTIONS } from './db';
import { rateLimit, requireAdmin, requireAuth, signToken, type AuthedRequest, type AuthUser } from './auth';
import { notifyNewConnect, notifyNewMessage, notifyNewPrayer, notifyNewTestimony } from './mail';
import { validatePrayer, type PrayerRequest } from '../../shared/prayer';
import { validateTestimony, type TestimonyRequest } from '../../shared/testimony';
import { validateConnect, type ConnectRequest } from '../../shared/connect';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { deleteImage, IMAGE_TYPES, listImages, MAX_VIDEO_BYTES, MEDIA_TYPES, saveImage, UPLOADS_DIR, uploadPath, usingBlob, VIDEO_TYPES } from './storage';
import type { ChurchEvent } from '../../shared/types';

/**
 * The Express app, shared by the Vercel function (api/index.ts) and the local
 * server (server/index.ts).
 */
const app = express();
export default app;
app.set('trust proxy', 1); // behind nginx
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));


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


// Local-disk uploads (development). On Vercel, images are served by Vercel Blob.
if (!usingBlob()) app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '30d', immutable: true, fallthrough: false }));

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/health/db', h(async (_req, res) => { await db().query('SELECT 1'); res.json({ ok: true }); }));

// Make sure tables exist before any other API request (once per instance).
app.use('/api', (_req, _res, next) => { ensureDb().then(() => next(), next); });

// ---------------------------------------------------------------------------
// PUBLIC API (used by the website)
// ---------------------------------------------------------------------------
app.get('/api/site', h(async (_req, res) => {
  const { rows } = await db().query('SELECT section, data FROM cms_sections');
  const out: Record<string, unknown> = {};
  for (const r of rows) if (isSection(r.section)) out[r.section] = r.data;
  // Head-counts for events with RSVP on, so cards can show "N attending".
  const counts = await db().query('SELECT event_id, sum(attendees)::int AS n FROM event_rsvps GROUP BY event_id');
  out.rsvpCounts = Object.fromEntries(counts.rows.map((r) => [r.event_id, r.n]));
  res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=300');
  res.json(out);
}));

async function getEvents(): Promise<ChurchEvent[]> {
  const { rows } = await db().query(`SELECT data FROM cms_sections WHERE section = 'events'`);
  return (rows[0]?.data ?? []) as ChurchEvent[];
}
const todayAccra = () => new Date().toISOString().slice(0, 10); // Accra is UTC+0

app.post('/api/events/:id/rsvp', rateLimit('rsvp', 8, 10 * 60e3), h(async (req, res) => {
  const b = req.body ?? {};
  if (b.website) return res.sendStatus(204); // honeypot
  const event = (await getEvents()).find((e) => e.id === req.params.id);
  if (!event || !event.rsvpEnabled) return res.status(404).json({ error: 'Registration is not open for this event.' });
  if ((event.endDate || event.date) < todayAccra()) return res.status(400).json({ error: 'This event has already taken place.' });
  const name = str(b.name, 120), phone = str(b.phone, 40), email = str(b.email, 254).toLowerCase();
  const attendees = Math.max(1, Math.min(50, Math.floor(Number(b.attendees) || 1)));
  if (name.length < 2) return res.status(400).json({ error: 'Please enter your name.' });
  if (!/^[+\d][\d\s()-]{6,}$/.test(phone)) return res.status(400).json({ error: 'Please enter a valid phone number.' });
  if (email && !isEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address, or leave it blank.' });
  // Same phone registering again for the same event updates their entry instead of duplicating it.
  const existing = await db().query('SELECT id FROM event_rsvps WHERE event_id = $1 AND phone = $2', [event.id, phone]);
  if (existing.rows[0]) {
    await db().query('UPDATE event_rsvps SET name=$2, email=$3, attendees=$4, created_at=now() WHERE id=$1', [existing.rows[0].id, name, email || null, attendees]);
  } else {
    await db().query('INSERT INTO event_rsvps (event_id,name,phone,email,attendees) VALUES ($1,$2,$3,$4,$5)', [event.id, name, phone, email || null, attendees]);
  }
  res.json({ ok: true, updated: !!existing.rows[0] });
}));

app.post('/api/connect', rateLimit('connect', 5, 10 * 60e3), h(async (req, res) => {
  const b = (req.body ?? {}) as Partial<ConnectRequest>;
  if (b.website) return res.sendStatus(204); // honeypot
  const c = {
    name: str(b.name, 120), phone: str(b.phone, 40), residence: str(b.residence, 160), email: str(b.email, 254).toLowerCase(),
    gender: b.gender, ageGroup: b.ageGroup, heardVia: b.heardVia, intention: b.intention, contactPref: b.contactPref,
  } as ConnectRequest;
  const err = validateConnect(c);
  if (err) return res.status(400).json({ error: err });
  await db().query(
    `INSERT INTO connect_cards (name, phone, residence, email, gender, age_group, heard_via, intention, contact_pref)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [c.name, c.phone || null, c.residence || null, c.email || null, c.gender, c.ageGroup, c.heardVia, c.intention, c.contactPref]);
  await notifyNewConnect(c);
  res.sendStatus(204);
}));

app.post('/api/testimony', rateLimit('testimony', 5, 10 * 60e3), h(async (req, res) => {
  const b = (req.body ?? {}) as Partial<TestimonyRequest>;
  if (b.website) return res.sendStatus(204); // honeypot
  const t = { testimony: str(b.testimony, 5000), name: str(b.name, 120), contact: str(b.contact, 254) };
  const err = validateTestimony(t);
  if (err) return res.status(400).json({ error: err });
  await db().query('INSERT INTO testimonies (testimony, name, contact) VALUES ($1,$2,$3)', [t.testimony, t.name || null, t.contact || null]);
  await notifyNewTestimony(t);
  res.sendStatus(204);
}));

app.post('/api/prayer', rateLimit('prayer', 5, 10 * 60e3), h(async (req, res) => {
  const b = (req.body ?? {}) as Partial<PrayerRequest>;
  if (b.website) return res.sendStatus(204); // honeypot
  const p = {
    firstName: str(b.firstName, 80), lastName: str(b.lastName, 80), phone: str(b.phone, 40), email: str(b.email, 254).toLowerCase(),
    request: str(b.request, 5000), forLovedOne: !!b.forLovedOne, lovedOneName: b.forLovedOne ? str(b.lovedOneName, 120) : '', wantsContact: !!b.wantsContact,
  };
  const err = validatePrayer(p);
  if (err) return res.status(400).json({ error: err });
  await db().query(
    `INSERT INTO prayer_requests (first_name,last_name,phone,email,request,for_loved_one,loved_one_name,wants_contact) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [p.firstName, p.lastName, p.phone || null, p.email, p.request, p.forLovedOne, p.lovedOneName || null, p.wantsContact]);
  await notifyNewPrayer(p);
  res.sendStatus(204);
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
  await notifyNewMessage(msg); // awaited: serverless functions can freeze right after responding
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
  const [m, u, s, e, r, cc, tt, pr] = await Promise.all([
    db().query('SELECT count(*)::int AS total, count(*) FILTER (WHERE NOT is_read)::int AS unread FROM contact_messages'),
    db().query('SELECT count(*)::int AS n FROM newsletter_subscribers'),
    db().query('SELECT max(updated_at) AS last FROM cms_sections'),
    db().query(`SELECT data FROM cms_sections WHERE section = 'events'`),
    db().query('SELECT event_id, sum(attendees)::int AS n FROM event_rsvps GROUP BY event_id'),
    db().query('SELECT count(*)::int AS total, count(*) FILTER (WHERE NOT followed_up)::int AS pending FROM connect_cards'),
    db().query('SELECT count(*)::int AS total, count(*) FILTER (WHERE NOT reviewed)::int AS fresh FROM testimonies'),
    db().query('SELECT count(*)::int AS total, count(*) FILTER (WHERE NOT prayed)::int AS pending FROM prayer_requests'),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const events = (e.rows[0]?.data ?? []) as ChurchEvent[];
  const upcomingIds = new Set(events.filter((x) => (x.endDate || x.date) >= today).map((x) => x.id));
  res.json({
    messages: m.rows[0].total, unread: m.rows[0].unread, subscribers: u.rows[0].n,
    upcomingEvents: upcomingIds.size, lastUpdated: s.rows[0].last,
    connectTotal: cc.rows[0].total, connectPending: cc.rows[0].pending,
    testimoniesTotal: tt.rows[0].total, testimoniesNew: tt.rows[0].fresh,
    prayerTotal: pr.rows[0].total, prayerPending: pr.rows[0].pending,
    upcomingRsvps: r.rows.filter((x) => upcomingIds.has(x.event_id)).reduce((a, x) => a + x.n, 0),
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
// Vercel caps request bodies at 4.5 MB, so the admin resizes images in the
// browser before uploading (see admin/src/components/MediaPicker.tsx).
const upload = multer({
  storage: multer.memoryStorage(),
  // Locally there's no Vercel limit, so videos can go through here too.
  limits: { fileSize: usingBlob() ? 4 * 1024 * 1024 : MAX_VIDEO_BYTES, files: 10 },
  // SVG is deliberately excluded: it can carry scripts.
  fileFilter: (_req, file, cb) => cb(null, file.mimetype in (usingBlob() ? IMAGE_TYPES : MEDIA_TYPES)),
});

admin.post('/media', (req, res, next) => {
  upload.array('files', 10)(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Images must be under 4 MB.' : err.message });
    const files = (req.files as Express.Multer.File[]) ?? [];
    if (files.length === 0) return res.status(400).json({ error: 'Only JPG, PNG, WebP or GIF images (or MP4/WebM/MOV videos) can be uploaded.' });
    try {
      const saved = await Promise.all(files.map((f) => saveImage(f.buffer, f.originalname, f.mimetype)));
      res.json({ files: saved });
    } catch (e) { next(e); }
  });
});

admin.get('/media', h(async (_req, res) => res.json({ files: await listImages() })));

/** Tells the admin whether videos go straight to Vercel Blob (production) or through this server (local). */
admin.get('/media/config', (_req, res) => res.json({ direct: usingBlob(), maxVideoBytes: MAX_VIDEO_BYTES }));

/**
 * Issues a short-lived token so the browser can upload a video straight to
 * Vercel Blob — videos are far bigger than Vercel's 4.5 MB request limit.
 * Already behind requireAuth, so only signed-in users get tokens.
 */
admin.post('/media/blob-token', h(async (req: AuthedRequest, res) => {
  if (!usingBlob()) return res.status(400).json({ error: 'Direct uploads need Vercel Blob (BLOB_READ_WRITE_TOKEN).' });
  const body = req.body as HandleUploadBody;
  const result = await handleUpload({
    body,
    request: req,
    onBeforeGenerateToken: async (pathname) => {
      if (!pathname.startsWith('uploads/') || pathname.includes('..')) throw new Error('Invalid upload path.');
      return {
        allowedContentTypes: Object.keys(VIDEO_TYPES),
        maximumSizeInBytes: MAX_VIDEO_BYTES,
        addRandomSuffix: false,
        cacheControlMaxAge: 60 * 60 * 24 * 365,
        tokenPayload: req.user.email,
      };
    },
  });
  res.json(result);
}));

/** Path to use for a direct upload, so names match server-side uploads. */
admin.post('/media/upload-path', (req, res) => {
  const mime = String(req.body?.type ?? '');
  if (!(mime in VIDEO_TYPES)) return res.status(400).json({ error: 'Only MP4, WebM or MOV videos can be uploaded this way.' });
  res.json({ pathname: uploadPath(String(req.body?.name ?? 'video'), mime) });
});

admin.delete('/media', h(async (req, res) => {
  const ok = await deleteImage(String(req.query.url ?? ''));
  if (!ok) return res.status(400).json({ error: 'Invalid file.' });
  res.sendStatus(204);
}));

// --- Let's Connect cards ---
admin.get('/connect', h(async (_req, res) => {
  const { rows } = await db().query('SELECT * FROM connect_cards ORDER BY created_at DESC LIMIT 5000');
  res.json({ cards: rows });
}));
admin.patch('/connect/:id', h(async (req, res) => {
  const id = Number(req.params.id);
  if (typeof req.body?.followedUp === 'boolean') await db().query('UPDATE connect_cards SET followed_up = $2 WHERE id = $1', [id, req.body.followedUp]);
  if (typeof req.body?.notes === 'string') await db().query('UPDATE connect_cards SET notes = $2 WHERE id = $1', [id, str(req.body.notes, 4000) || null]);
  res.sendStatus(204);
}));
admin.delete('/connect/:id', h(async (req, res) => {
  await db().query('DELETE FROM connect_cards WHERE id = $1', [Number(req.params.id)]);
  res.sendStatus(204);
}));
admin.get('/connect.csv', h(async (_req, res) => {
  const { rows } = await db().query('SELECT * FROM connect_cards ORDER BY created_at');
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = 'submitted_at,name,phone,email,residence,gender,age_group,heard_via,intention,contact_by,followed_up,notes';
  const body = rows.map((r) => [new Date(r.created_at).toISOString(), r.name, r.phone, r.email, r.residence, r.gender, r.age_group,
    r.heard_via, r.intention, r.contact_pref, r.followed_up ? 'yes' : 'no', r.notes].map(esc).join(','));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="lets-connect-cards.csv"');
  res.send([head, ...body].join('\n'));
}));

// --- Prayer requests ---
admin.get('/prayer', h(async (_req, res) => {
  const { rows } = await db().query('SELECT * FROM prayer_requests ORDER BY created_at DESC LIMIT 5000');
  res.json({ requests: rows });
}));
admin.patch('/prayer/:id', h(async (req, res) => {
  const id = Number(req.params.id);
  if (typeof req.body?.prayed === 'boolean') await db().query('UPDATE prayer_requests SET prayed = $2 WHERE id = $1', [id, req.body.prayed]);
  if (typeof req.body?.notes === 'string') await db().query('UPDATE prayer_requests SET notes = $2 WHERE id = $1', [id, str(req.body.notes, 4000) || null]);
  res.sendStatus(204);
}));
admin.delete('/prayer/:id', h(async (req, res) => {
  await db().query('DELETE FROM prayer_requests WHERE id = $1', [Number(req.params.id)]);
  res.sendStatus(204);
}));
admin.get('/prayer.csv', h(async (_req, res) => {
  const { rows } = await db().query('SELECT * FROM prayer_requests ORDER BY created_at');
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = ['submitted_at,first_name,last_name,phone,email,request,for_loved_one,loved_one,wants_contact,prayed_for,notes',
    ...rows.map((r) => [new Date(r.created_at).toISOString(), r.first_name, r.last_name, r.phone, r.email, r.request,
      r.for_loved_one ? 'yes' : 'no', r.loved_one_name, r.wants_contact ? 'yes' : 'no', r.prayed ? 'yes' : 'no', r.notes].map(esc).join(','))];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="prayer-requests.csv"');
  res.send(lines.join('\n'));
}));

// --- Testimonies ---
admin.get('/testimonies', h(async (_req, res) => {
  const { rows } = await db().query('SELECT * FROM testimonies ORDER BY created_at DESC LIMIT 5000');
  res.json({ testimonies: rows });
}));
admin.patch('/testimonies/:id', h(async (req, res) => {
  await db().query('UPDATE testimonies SET reviewed = $2 WHERE id = $1', [Number(req.params.id), !!req.body?.reviewed]);
  res.sendStatus(204);
}));
admin.delete('/testimonies/:id', h(async (req, res) => {
  await db().query('DELETE FROM testimonies WHERE id = $1', [Number(req.params.id)]);
  res.sendStatus(204);
}));
admin.get('/testimonies.csv', h(async (_req, res) => {
  const { rows } = await db().query('SELECT * FROM testimonies ORDER BY created_at');
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = ['submitted_at,name,contact,testimony,reviewed',
    ...rows.map((r) => [new Date(r.created_at).toISOString(), r.name, r.contact, r.testimony, r.reviewed ? 'yes' : 'no'].map(esc).join(','))];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="testimonies.csv"');
  res.send(lines.join('\n'));
}));

// --- Event RSVPs ---
admin.get('/rsvps', h(async (_req, res) => {
  const { rows } = await db().query('SELECT * FROM event_rsvps ORDER BY created_at DESC LIMIT 5000');
  res.json({ rsvps: rows });
}));
admin.get('/rsvps.csv', h(async (req, res) => {
  const eventId = String(req.query.eventId ?? '');
  const events = await getEvents();
  const title = (id: string) => events.find((e) => e.id === id)?.title ?? id;
  const { rows } = await db().query(
    `SELECT * FROM event_rsvps ${eventId ? 'WHERE event_id = $1' : ''} ORDER BY event_id, created_at`, eventId ? [eventId] : []);
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = ['event,name,phone,email,attendees,registered_at',
    ...rows.map((r) => [title(r.event_id), r.name, r.phone, r.email, r.attendees, new Date(r.created_at).toISOString()].map(esc).join(','))];
  const slug = eventId ? title(eventId).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) : 'all-events';
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="rsvps-${slug}.csv"`);
  res.send(lines.join('\n'));
}));
admin.delete('/rsvps/:id', h(async (req, res) => {
  await db().query('DELETE FROM event_rsvps WHERE id = $1', [Number(req.params.id)]);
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
  res.setHeader('Content-Disposition', 'attachment; filename="solic-temple-subscribers.csv"');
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
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'That content is too large to save.' });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
  console.error('[api] error:', err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

