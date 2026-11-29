# ICGC Christ Temple — website + CMS

The new site for International Central Gospel Church, Christ Temple
(ct.centralgospel.com), in the De Elites style, plus a content management system
so the church office can update it without a developer.

```
web/      Public website: React 19 + Vite + Tailwind v4 + Motion. Deploys to Vercel.
cms/      CMS: Express + Postgres API, with a React admin dashboard served by the same server.
          Deploys to the Ubicloud VM (same setup as De Elites).
shared/   Content model (types.ts) + built-in default content (defaults.ts), used by both.
deploy/   systemd service, nginx config and one-time VM setup script for the CMS.
```

## How it fits together

```
 Visitors ──► web (Vercel) ──GET /api/site───────► cms (VM :3100) ──► Postgres
                          ──POST /api/contact────►
                          ──POST /api/newsletter─►
 Church office ──► cms admin dashboard (https://<cms-domain>/) ──► same API
```

- The website loads all content in one request (`GET /api/site`) and falls back to
  `shared/defaults.ts` for anything missing, or if the CMS is unreachable.
- On first boot the CMS seeds every section with those defaults, so the admin opens
  with the current site content ready to edit.

## Local development

You need Node 20 and a Postgres database.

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
| Homepage | Hero Banner, Who We Are, Our Story, Service Times, **Events**, Next Steps, Watch & Listen, Giving |
| Footer | Social Media, ICGC Family Links, Legal Links |

Also:
- **Messages**: the "Write To Us" inbox, with read/unread, reply by email and delete. Optional email alerts via SMTP.
- **Subscribers**: newsletter sign-ups, with search, delete and CSV export.
- **Media Library**: drag-and-drop image uploads (JPG/PNG/WebP/GIF, 8 MB max), reusable from any image field.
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
| GET | `/api/health`, `/api/health/db` | Health checks |
| GET | `/uploads/…` | Uploaded images |

Admin (Bearer JWT from `POST /api/auth/login`, valid 12 h; login rate limited 10 per 15 min):
`GET /api/auth/me` · `POST /api/auth/change-password` ·
`GET /api/admin/stats` · `GET /api/admin/content` · `PUT /api/admin/content/:section` · `POST /api/admin/content/:section/reset` ·
`GET|POST|DELETE /api/admin/media` · `GET /api/admin/messages` · `PATCH|DELETE /api/admin/messages/:id` ·
`GET /api/admin/subscribers` · `GET /api/admin/subscribers.csv` · `DELETE /api/admin/subscribers/:id` ·
`GET|POST /api/admin/users` · `PATCH|DELETE /api/admin/users/:id` (admins only)

Database tables are created automatically on boot: `cms_sections` (one JSONB row per
section), `admin_users`, `contact_messages`, `newsletter_subscribers`.

## Deploying

### CMS → Ubicloud VM

It runs beside De Elites on the same VM, on port 3100, behind its own nginx `server_name`.

1. **Create a database** for it (e.g. `icgc_ct`) on your Postgres.
2. **Pick a domain** for the CMS (e.g. `cms.<church-domain>`) and point an A record at the VM.
3. **On the VM**, clone this repo and run the setup script:
   ```bash
   export CMS_DOMAIN="cms.example.org"
   export DATABASE_URL="postgresql://…/icgc_ct?sslmode=require"
   export ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="temporary-strong-password"
   export CORS_ORIGINS="https://ct.centralgospel.com,https://<project>.vercel.app"
   ./deploy/setup-vm.sh
   sudo certbot --nginx -d "$CMS_DOMAIN"
   ```
   It generates `JWT_SECRET` for you. Uploads are stored in `~/apps/icgc-ct-uploads`, outside the deploy folder.
4. **Add GitHub Actions secrets** to this repo (Settings → Secrets and variables → Actions):
   `VM_SSH_PRIVATE_KEY`, `VM_HOST`, `VM_USER` (same values as De Elites) and
   `CMS_APP_DIR` = `/home/<user>/apps/icgc-ct-cms`.
5. **Push to `main`** (or run the *Deploy CMS* workflow). It type-checks, builds, syncs and restarts.
   Only changes under `cms/`, `shared/` or `deploy/` trigger it.
6. Sign in, change your password, then remove `ADMIN_PASSWORD` from `~/apps/icgc-ct-cms/.env`.

Logs: `journalctl --user -u icgc-ct-cms -f`

### Website → Vercel

Import the repo in Vercel with:
- **Root Directory:** `web` (keep "Include files outside the root directory" on, since `shared/` is used)
- **Framework:** Vite
- **Environment variable:** `VITE_API_URL=https://<cms-domain>`

Then add the Vercel URL (and the final domain) to `CORS_ORIGINS` on the VM and restart the service.
