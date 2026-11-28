import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { getDb } from './backend/config/db.ts';
import { createRateLimiter } from './backend/config/rateLimit.ts';
import {
  hashPassword,
  optionalAuth,
  requireAuth,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './backend/auth/session.ts';
import { verifyProductIdentifier } from './backend/verification/engine.ts';
import { inspectProductPhoto } from './backend/ai/inspect.ts';
import { adminRouter } from './backend/admin/routes.ts';
import type { VerificationMethod, VerificationStatus } from './src/types/truecheck.ts';

async function startServer() {
  getDb();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  const authLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 20,
    message: 'Too many authentication attempts. Please wait a minute and try again.',
  });

  const verifyLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 40,
    message: 'Too many verification requests. Please wait a moment before trying again.',
  });

  const aiLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 12,
    message: 'AI inspection rate limit reached. Please wait a minute before uploading another image.',
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'truecheck-mvp' });
  });

  // Authentication Routes
  app.post('/api/auth/signup', authLimiter, (req: Request, res: Response) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (fullName.length < 2 || fullName.length > 80) {
      res.status(400).json({ error: 'Full name must be between 2 and 80 characters.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const db = getDb();
    const existing = db.prepare('SELECT uid FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const uid = `usr_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    db.prepare(
      `
      INSERT INTO users (uid, full_name, email, password_hash, role, account_status, created_at)
      VALUES (?, ?, ?, ?, 'user', 'active', ?)
    `,
    ).run(uid, fullName, email, passwordHash, now);

    const user = {
      uid,
      fullName,
      email,
      role: 'user' as const,
      accountStatus: 'active',
      createdAt: now,
    };
    const token = signSessionToken(uid, 'user');
    res.status(201).json({ user, token });
  });

  app.post('/api/auth/login', authLimiter, (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = getDb();
    const row = db
      .prepare(
        'SELECT uid, full_name, email, password_hash, role, account_status, created_at FROM users WHERE email = ?',
      )
      .get(email) as
      | {
          uid: string;
          full_name: string;
          email: string;
          password_hash: string;
          role: string;
          account_status: string;
          created_at: string;
        }
      | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (row.account_status !== 'active') {
      res.status(403).json({ error: 'This account has been deactivated.' });
      return;
    }

    const role = row.role === 'admin' ? 'admin' : 'user';
    const user = {
      uid: row.uid,
      fullName: row.full_name,
      email: row.email,
      role,
      accountStatus: row.account_status,
      createdAt: row.created_at,
    };
    const token = signSessionToken(row.uid, role);
    res.json({ user, token });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/forgot-password', authLimiter, (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    res.json({
      message:
        'Password reset email delivery is not configured in this standalone preview. If you remember your password you can sign in, or create a new account to save verification history.',
    });
  });

  // Public & Authenticated Product Verification Engine
  app.post('/api/verify', verifyLimiter, optionalAuth, (req: AuthenticatedRequest, res: Response) => {
    const rawCode = typeof req.body?.code === 'string' ? req.body.code : '';
    const method: VerificationMethod = req.body?.method === 'qr' ? 'qr' : 'manual';

    try {
      const result = verifyProductIdentifier({
        rawInput: rawCode,
        method,
        userId: req.user?.uid ?? null,
      });
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Verification request failed.';
      res.status(400).json({ error: message });
    }
  });

  // AI Product Photo Inspection (Gemini Server-Side)
  app.post(
    '/api/inspect',
    aiLimiter,
    optionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : '';
      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : '';
      const productHint = typeof req.body?.productHint === 'string' ? req.body.productHint : '';

      try {
        const result = await inspectProductPhoto({
          imageBase64,
          mimeType,
          productHint,
          userId: req.user?.uid ?? null,
        });
        res.json(result);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to complete AI visual inspection.';
        const statusCode =
          message.includes('GEMINI_API_KEY') || message.includes('empty response') ? 503 : 400;
        res.status(statusCode).json({ error: message });
      }
    },
  );

  // Authenticated User History & Dashboard Stats
  app.get('/api/history/stats', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const uid = req.user!.uid;

    const statusRows = db
      .prepare(
        `
        SELECT status, COUNT(*) as count
        FROM verification_records
        WHERE user_id = ?
        GROUP BY status
      `,
      )
      .all(uid) as Array<{ status: VerificationStatus; count: number }>;

    const aiCountRow = db
      .prepare('SELECT COUNT(*) as count FROM ai_inspections WHERE user_id = ?')
      .get(uid) as { count: number };

    const stats = {
      total: 0,
      real: 0,
      suspicious: 0,
      fake: 0,
      unverified: 0,
      aiInspections: aiCountRow.count,
    };

    for (const row of statusRows) {
      stats.total += row.count;
      if (row.status === 'REAL') stats.real = row.count;
      if (row.status === 'SUSPICIOUS') stats.suspicious = row.count;
      if (row.status === 'FAKE') stats.fake = row.count;
      if (row.status === 'UNVERIFIED') stats.unverified = row.count;
    }

    res.json({ stats });
  });

  app.get('/api/history', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const uid = req.user!.uid;
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const statusFilter =
      typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : 'ALL';

    const rows = db
      .prepare(
        `
        SELECT
          vr.id, vr.product_id, vr.method, vr.status, vr.title, vr.reason,
          vr.code_reference, vr.risk_signals, vr.created_at,
          p.name AS product_name, p.brand AS product_brand, p.image_url AS product_image
        FROM verification_records vr
        LEFT JOIN products p ON p.id = vr.product_id
        WHERE vr.user_id = ?
        ORDER BY vr.created_at DESC
        LIMIT 200
      `,
      )
      .all(uid) as Array<{
      id: string;
      product_id: string | null;
      product_name: string | null;
      product_brand: string | null;
      product_image: string | null;
      method: string;
      status: string;
      title: string;
      reason: string;
      code_reference: string | null;
      risk_signals: string;
      created_at: string;
    }>;

    const mapped = rows
      .map((row) => ({
        id: row.id,
        productId: row.product_id,
        productName: row.product_name,
        productBrand: row.product_brand,
        productImage: row.product_image,
        method: row.method,
        status: row.status,
        title: row.title,
        reason: row.reason,
        codeReference: row.code_reference,
        riskSignals: JSON.parse(row.risk_signals || '[]') as string[],
        createdAt: row.created_at,
      }))
      .filter((item) => {
        if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
        if (!search) return true;
        return (
          (item.productName ?? '').toLowerCase().includes(search) ||
          (item.productBrand ?? '').toLowerCase().includes(search) ||
          (item.codeReference ?? '').toLowerCase().includes(search) ||
          item.title.toLowerCase().includes(search)
        );
      });

    const aiRows = db
      .prepare(
        `
        SELECT id, product_hint, assessment, summary, observations, warning_signals,
               uncertainty, limitations, recommended_actions, created_at
        FROM ai_inspections
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 50
      `,
      )
      .all(uid) as Array<{
      id: string;
      product_hint: string | null;
      assessment: string;
      summary: string;
      observations: string;
      warning_signals: string;
      uncertainty: string;
      limitations: string;
      recommended_actions: string;
      created_at: string;
    }>;

    res.json({
      verifications: mapped,
      inspections: aiRows.map((r) => ({
        inspectionId: r.id,
        productHint: r.product_hint,
        assessment: r.assessment,
        summary: r.summary,
        observations: JSON.parse(r.observations || '[]') as string[],
        warningSignals: JSON.parse(r.warning_signals || '[]') as string[],
        uncertainty: r.uncertainty,
        limitations: r.limitations,
        recommendedActions: JSON.parse(r.recommended_actions || '[]') as string[],
        createdAt: r.created_at,
      })),
    });
  });

  // Protected Admin Routes
  app.use('/api/admin', adminRouter);

  // Vite dev middleware or production static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TRUECHECK server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TRUECHECK server:', err);
  process.exit(1);
});
