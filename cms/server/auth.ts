import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';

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

/** Tiny in-memory rate limiter (per IP + bucket). Fine for a single Node process. */
const hits = new Map<string, number[]>();
export function rateLimit(bucket: string, max: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${bucket}:${req.ip}`;
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      res.setHeader('Retry-After', Math.ceil(windowMs / 1000));
      return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.every((t) => now - t > 3600e3)) hits.delete(k); }, 600e3).unref();
