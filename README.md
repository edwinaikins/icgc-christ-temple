# ICGC Solic Temple — website + CMS

The new site for International Central Gospel Church, Solic Temple
(ct.centralgospel.com), in the De Elites style, plus a content management system
so the church office can update it without a developer.

```
web/      Public website: React 19 + Vite + Tailwind v4 + Motion.          → Vercel project #1
cms/      CMS: Express API (Vercel serverless function) + React admin.  → Vercel project #2
          Postgres (Neon) for content, Vercel Blob for images.
shared/   Content model (types.ts) + built-in default content (defaults.ts), used by both.
```

## How it fits together

```
 Visitors ──► web (Vercel) ──GET /api/site───────► cms (Vercel function) ──► Postgres (Neon)
                          ──POST /api/contact────►                      └─► Vercel Blob (images)
                          ──POST /api/newsletter─►
 Church office ──► cms admin dashboard (https://<cms-project>.vercel.app/) ──► same API
```

- The website loads all content in one request (`GET /api/site`) and falls back to
  `shared/defaults.ts` for anything missing, or if the CMS is unreachable.
- On first boot the CMS seeds every section with those defaults, so the admin opens
  with the current site content ready to edit.

## Local development

You need Node 20 and a Postgres database. Locally, images are saved to `cms/uploads/`
instead of Vercel Blob.

```bash
# 1. CMS
cd cms
cp .env.example .env          # set DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm run dev                   # API on :3100, admin dashboard on http://localhost:5174

# 2. Website (second terminal)
cd web
cp .env.example .env          # VITE_API_URL=http://127.0.0.1:3100
npm install
npm run dev                   # http://localhost:5173
```

Make sure `CORS_ORIGINS` in `cms/.env` includes `http://localhost:5173`.

## The admin dashboard

Sign in at the CMS domain root. Everything on the homepage is editable:

| Group | Sections |
|---|---|
| Site | Site Settings (name, logo, live stream & connect links), Contact Details |
| Homepage | Hero Banner, Who We Are, Our Story, Service Times, **Events**, **Gallery**, Next Steps, Watch & Listen, Giving |
| Footer | Social Media, ICGC Family Links, Legal Links |

Also:
- **Events**: category, dates (multi-day too), banner, website registration (“I’ll Attend”) and a photo/video gallery per event.
  Past events move to a *Past* tab with their galleries. Each event has a share link (`/events/<id>`).
- **Gallery**: albums of photos and videos, filtered by category, plus Photos and Videos views across the whole site.
  Videos can be uploaded (MP4/WebM/MOV, up to 300 MB, sent straight to Vercel Blob) or pasted as YouTube, TikTok,
  Facebook or Instagram links. Each album has a share link (`/gallery/<id>`).
- **Let's Connect**: the visitor card (name, phone, residence, email, gender, age group, how they heard, what applies,
  how to contact them), opened from the menu button, the Next Steps card or `/connect`. Admin list with
  follow-up status, notes, one-tap Call / WhatsApp / SMS / Email and CSV export. Set *Site Settings → Let's Connect link*
  to an external URL to use another form instead.
- **Prayer Requests**: confidential prayer request form (first/last name, phone, email, request, “for a loved one” with
  their name, “want the prayer team to contact me”), opened from the Next Steps card or `/prayer`. Admin list with
  To pray / Want contact / Prayed for, private notes, Call/Email and CSV export. Optional email alert to `PRAYER_EMAIL`
  (falls back to `NOTIFY_EMAIL`).
- **Testimonies**: “Praise Report” form (testimony, optional name and contact), opened from the Next Steps card or
  `/testimony`. Admin list with new/reviewed, copy-to-share and CSV export. Any link set to `/connect`, `/testimony` or `/prayer`
  opens the matching built-in form.
- **Event RSVPs**: who registered for each event, people expected, CSV export.
- **Messages**: the "Write To Us" inbox, with read/unread, reply by email and delete. Optional email alerts via SMTP.
- **Subscribers**: newsletter sign-ups, with search, delete and CSV export.
- **Media Library**: drag-and-drop image uploads (JPG/PNG/WebP/GIF), reusable from any image field. Large photos
  are resized in the browser (longest side 2400px, WebP) before upload, which keeps them under Vercel's
  4.5 MB request limit and makes the site faster on mobile data.
- **Users**: *Administrators* manage users; *Editors* manage content, messages and subscribers.
- **My Account**: change password.

Edits go into a draft. **Save & publish** makes them live; **Discard** throws them away. You're
warned before leaving a page with unsaved changes. Each section has **Reset to default**.

The editor forms are generated from `cms/admin/src/lib/schema.ts`. To add a field to the site:
add it to `shared/types.ts`, show it in the `web/` component, and add one line to `schema.ts`.

## API

Public (CORS-restricted to `CORS_ORIGINS`):

| Method | Path | |
|---|---|---|
| GET | `/api/site` | All content sections (`SiteContent`, see `shared/types.ts`) |
| POST | `/api/contact` | `{ name, email, phone?, subject, message }`. Rate limited 5 per 10 min per IP, with a honeypot field |
| POST | `/api/newsletter` | `{ email }` |
| POST | `/api/connect` | Let's Connect card (see `shared/connect.ts`). Rate limited 5 per 10 min, honeypot |
| POST | `/api/prayer` | Prayer request (see `shared/prayer.ts`). Rate limited, honeypot |
| POST | `/api/testimony` | `{ testimony, name?, contact? }` (see `shared/testimony.ts`). Rate limited, honeypot |
| POST | `/api/events/:id/rsvp` | `{ name, phone, email?, attendees }`. Rate limited, honeypot; same phone updates its entry |
| GET | `/api/health`, `/api/health/db` | Health checks |
| GET | `/uploads/…` | Uploaded images (local dev only; on Vercel images have Blob CDN URLs) |

Admin (Bearer JWT from `POST /api/auth/login`, valid 12 h; login rate limited 10 per 15 min):
`GET /api/auth/me` · `POST /api/auth/change-password` ·
`GET /api/admin/stats` · `GET /api/admin/content` · `PUT /api/admin/content/:section` · `POST /api/admin/content/:section/reset` ·
`GET|POST|DELETE /api/admin/media` · `POST /api/admin/media/blob-token` (direct video uploads) · `GET /api/admin/rsvps` · `GET /api/admin/rsvps.csv` · `DELETE /api/admin/rsvps/:id` · `GET /api/admin/messages` · `PATCH|DELETE /api/admin/messages/:id` ·
`GET /api/admin/subscribers` · `GET /api/admin/subscribers.csv` · `DELETE /api/admin/subscribers/:id` ·
`GET|POST /api/admin/users` · `PATCH|DELETE /api/admin/users/:id` (admins only)

Database tables are created automatically on the first request: `cms_sections` (one JSONB
row per section), `admin_users`, `contact_messages`, `newsletter_subscribers`, `event_rsvps`, `connect_cards`, `testimonies`, `prayer_requests`, `rate_limits`.
Rate limits live in Postgres so they hold across serverless instances.

## Deploying to Vercel

The repo deploys as **two Vercel projects**, both importing this same GitHub repo. Every push
to `main` redeploys them.

### 1. CMS project (deploy this first)

1. Vercel → **Add New → Project** → import `edwinaikins/icgc-christ-temple`.
2. **Project name:** e.g. `solic-temple-cms` · **Root Directory:** `cms` · Framework is picked up from `cms/vercel.json`.
   Leave **"Include files outside the root directory"** on, since the CMS imports `../shared`.
3. Before the first deploy, add the **Environment Variables**:
   | Name | Value |
   |---|---|
   | `JWT_SECRET` | a long random string (see `cms/.env.example`) |
   | `ADMIN_EMAIL` | your email |
   | `ADMIN_PASSWORD` | a strong temporary password |
   | `CORS_ORIGINS` | `https://<web-project>.vercel.app,https://ct.centralgospel.com` |
   | `SMTP_*`, `NOTIFY_EMAIL` | optional, for email alerts on new messages |
4. Deploy. Then open the project's **Storage** tab:
   - **Create Database → Neon (Postgres)** and connect it to the project. This sets `POSTGRES_URL`.
   - **Create → Blob** with **Public** access (the website must be able to show the files) and connect it. This sets `BLOB_READ_WRITE_TOKEN`.
5. **Redeploy** so the function picks up the new variables (Deployments → ⋯ → Redeploy).
6. Open `https://<cms-project>.vercel.app`, sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`, change your
   password under **My Account**, then delete `ADMIN_PASSWORD` from the Vercel env vars.
   The first request creates the tables and loads the current site content.

Check it's up: `https://<cms-project>.vercel.app/api/health/db` → `{"ok":true}`

### 2. Website project

1. **Add New → Project** → import the same repo again.
2. **Project name:** e.g. `solic-temple-web` · **Root Directory:** `web` · Framework: Vite.
   Keep "Include files outside the root directory" on.
3. **Environment Variable:** `VITE_API_URL=https://<cms-project>.vercel.app` (no trailing slash).
4. Deploy. If the website's URL differs from what you put in the CMS's `CORS_ORIGINS`, update that
   variable on the CMS project and redeploy the CMS.

### Custom domains

Add them in each project's **Settings → Domains**, e.g. `ct.centralgospel.com` → website and
`cms.ct.centralgospel.com` → CMS. After changing domains, update `VITE_API_URL` (website) and
`CORS_ORIGINS` (CMS) and redeploy both. `VITE_*` values are baked in at build time.

### Notes

- Function limits: requests up to 4.5 MB, 30 s timeout (`cms/vercel.json`). Image resizing keeps uploads well under that.
- The website caches `/api/site` for 30 seconds (`stale-while-revalidate` for 5 minutes), so edits appear within about a minute.
- To run the CMS somewhere other than Vercel: `npm start` in `cms/` serves the API and the admin on `PORT`.
  Set `DATABASE_URL`, and leave `BLOB_READ_WRITE_TOKEN` empty to store images on disk in `UPLOADS_DIR`.
