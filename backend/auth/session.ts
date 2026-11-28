import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { getDb, getMetaValue } from '../config/db.ts';
import type { UserProfile, UserRole } from '../../src/types/truecheck.ts';

export interface AuthenticatedRequest extends Request {
  user?: UserProfile;
}

interface TokenPayload {
  uid: string;
  role: UserRole;
  exp: number;
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getSigningSecret(): string {
  return process.env.SESSION_SECRET || getMetaValue('jwt_secret') || '';
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expectedBuffer = Buffer.from(keyHex, 'hex');
  const actualBuffer = crypto.scryptSync(password, salt, 64);
  if (expectedBuffer.length !== actualBuffer.length) return false;
  return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}

export function signSessionToken(uid: string, role: UserRole): string {
  const payload: TokenPayload = {
    uid,
    role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as TokenPayload;
    if (!decoded.uid || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function loadUserFromDb(uid: string): UserProfile | null {
  const db = getDb();
  const row = db
    .prepare(
      'SELECT uid, full_name, email, role, account_status, created_at FROM users WHERE uid = ?',
    )
    .get(uid) as
    | {
        uid: string;
        full_name: string;
        email: string;
        role: string;
        account_status: string;
        created_at: string;
      }
    | undefined;

  if (!row || row.account_status !== 'active') return null;

  return {
    uid: row.uid,
    fullName: row.full_name,
    email: row.email,
    role: row.role === 'admin' ? 'admin' : 'user',
    accountStatus: row.account_status,
    createdAt: row.created_at,
  };
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const payload = verifySessionToken(token);
    if (payload) {
      const user = loadUserFromDb(payload.uid);
      if (user) {
        req.user = user;
      }
    }
  }
  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
    return;
  }

  const user = loadUserFromDb(payload.uid);
  if (!user) {
    res.status(401).json({ error: 'Account unavailable or deactivated.' });
    return;
  }

  req.user = user;
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges are required.' });
    return;
  }
  next();
}
