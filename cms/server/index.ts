/**
 * Local server: `npm run dev` / `npm start`. On Vercel, api/index.ts is used instead
 * and the admin dashboard is served as static files.
 */
import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import app from './app';
import { ensureDb } from './db';

const PORT = Number(process.env.PORT) || 3100;

// Serve the built admin dashboard if present (`npm run build` → dist/admin).
const ADMIN_DIR = path.join(process.cwd(), 'dist', 'admin');
if (fs.existsSync(ADMIN_DIR)) {
  app.use(express.static(ADMIN_DIR, { index: false, maxAge: '1h' }));
  app.get('*', (_req, res) => res.sendFile(path.join(ADMIN_DIR, 'index.html')));
}

ensureDb()
  .then(() => app.listen(PORT, process.env.HOST || '127.0.0.1', () => console.log(`[cms] API on http://127.0.0.1:${PORT}`)))
  .catch((err) => { console.error('[cms] failed to start:', err); process.exit(1); });
