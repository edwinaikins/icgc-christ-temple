import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db';

export interface AuthUser { id: number; email: string; name: string; role: 'admin' | 'editor' }
export type AuthedRequest = Request & { user: AuthUser };

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error('JWT_SECRET must be set to a random string of at least 32 characters.');
  return s;
}

export const signToken = (u: AuthUser) => jwt.sign(u, secret(), { expiresIn: '12h' });

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Not signed in.' });
  try {
    const p = jwt.verify(token, secret()) as AuthUser;
    (req as AuthedRequest).user = { id: p.id, email: p.email, name: p.name, role: p.role };
    next();
  } catch {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if ((req as AuthedRequest).user?.role !== 'admin') return res.status(403).json({ error: 'Only administrators can do this.' });
  next();
}

/**
 * Rate limiter backed by Postgres, so it holds across serverless instances.
 * Counts hits per (bucket, IP) in a sliding window.
 */
export function rateLimit(bucket: string, max: number, windowMs: number) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = `${bucket}:${req.ip ?? 'unknown'}`;
      const { rows } = await db().query(
        `WITH ins AS (INSERT INTO rate_limits (key) VALUES ($1))
         SELECT count(*)::int AS n FROM rate_limits WHERE key = $1 AND at > now() - make_interval(secs => $2)`,
        [key, windowMs / 1000],
      );
      // Occasional cleanup of old rows.
      if (Math.random() < 0.02) db().query(`DELETE FROM rate_limits WHERE at < now() - interval '1 day'`).catch(() => {});
      if (rows[0].n >= max) {
        res.setHeader('Retry-After', Math.ceil(windowMs / 1000));
        return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
      }
      next();
    } catch (err) { next(err); }
  };
}
