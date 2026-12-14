import { del, list, put } from '@vercel/blob';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Image storage. On Vercel (BLOB_READ_WRITE_TOKEN set) images go to Vercel Blob
 * and are served from its CDN with absolute https:// URLs. Locally they're
 * written to UPLOADS_DIR and served by Express at /uploads/….
 */
export interface StoredFile { url: string; name: string; size: number; modified: string }

export const usingBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
export const UPLOADS_DIR = path.resolve(process.env.UPLOADS_DIR || './uploads');
const PREFIX = 'uploads/';

export const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
export const VIDEO_TYPES: Record<string, string> = { 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov', 'video/x-m4v': '.m4v' };
export const MEDIA_TYPES: Record<string, string> = { ...IMAGE_TYPES, ...VIDEO_TYPES };
/** Largest video accepted (direct-to-Blob uploads on Vercel). */
export const MAX_VIDEO_BYTES = 300 * 1024 * 1024;
const MEDIA_FILE = /\.(jpe?g|png|webp|gif|mp4|webm|mov|m4v)$/i;

/** Blob path for a new upload: uploads/yyyy-mm/<clean-name>-<random>.<ext> */
export function uploadPath(originalName: string, mime: string) {
  return `${PREFIX}${new Date().toISOString().slice(0, 7)}/${safeName(originalName, mime)}`;
}

function safeName(original: string, mime: string) {
  const base = path.parse(original).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'image';
  return `${base}-${crypto.randomBytes(4).toString('hex')}${MEDIA_TYPES[mime]}`;
}

export async function saveImage(buf: Buffer, originalName: string, mime: string): Promise<StoredFile> {
  const name = safeName(originalName, mime);
  const rel = `${new Date().toISOString().slice(0, 7)}/${name}`; // yyyy-mm/name
  if (usingBlob()) {
    const b = await put(PREFIX + rel, buf, { access: 'public', contentType: mime, cacheControlMaxAge: 60 * 60 * 24 * 365 });
    return { url: b.url, name, size: buf.length, modified: new Date().toISOString() };
  }
  const abs = path.join(UPLOADS_DIR, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, buf);
  return { url: `/uploads/${rel}`, name, size: buf.length, modified: new Date().toISOString() };
}

export async function listImages(): Promise<StoredFile[]> {
  const out: StoredFile[] = [];
  if (usingBlob()) {
    let cursor: string | undefined;
    do {
      const r = await list({ prefix: PREFIX, cursor, limit: 1000 });
      for (const b of r.blobs) if (MEDIA_FILE.test(b.pathname)) out.push({ url: b.url, name: b.pathname.split('/').pop()!, size: b.size, modified: new Date(b.uploadedAt).toISOString() });
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
  } else if (fs.existsSync(UPLOADS_DIR)) {
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (MEDIA_FILE.test(e.name)) {
          const st = fs.statSync(p);
          out.push({ url: '/uploads/' + path.relative(UPLOADS_DIR, p).split(path.sep).join('/'), name: e.name, size: st.size, modified: st.mtime.toISOString() });
        }
      }
    };
    walk(UPLOADS_DIR);
  }
  return out.sort((a, b) => b.modified.localeCompare(a.modified));
}

/** Deletes an image previously returned by saveImage/listImages. Returns false if the URL isn't ours. */
export async function deleteImage(url: string): Promise<boolean> {
  if (usingBlob()) {
    let u: URL;
    try { u = new URL(url); } catch { return false; }
    if (!u.hostname.endsWith('.blob.vercel-storage.com') || !u.pathname.startsWith('/' + PREFIX)) return false;
    await del(url);
    return true;
  }
  const abs = path.resolve(UPLOADS_DIR, url.replace(/^\/uploads\//, ''));
  if (!url.startsWith('/uploads/') || !abs.startsWith(UPLOADS_DIR + path.sep)) return false;
  fs.rmSync(abs, { force: true });
  return true;
}
