import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import { getDb, getMetaValue, hashCodeWithPepper, maskCode, setMetaValue } from '../config/db.ts';
import {
  hashPassword,
  requireAdmin,
  requireAuth,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from '../auth/session.ts';
import type {
  ProductRecord,
  ProductRegistrationStatus,
  SecurityCodeStatus,
  SecurityCodeSummary,
} from '../../src/types/truecheck.ts';

export const adminRouter = Router();

function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/') || url.startsWith('/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function timingSafeMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

adminRouter.get('/bootstrap-status', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const adminCountRow = db
    .prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'")
    .get() as { count: number };
  const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const dbPasscodeConfigured = Boolean(getMetaValue('admin_passcode_hash'));

  res.json({
    hasAdmin: adminCountRow.count > 0,
    envPasscodeConfigured,
    dbPasscodeConfigured,
    isAdmin: req.user?.role === 'admin',
  });
});

adminRouter.post('/claim', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

  if (user.role === 'admin') {
    const token = signSessionToken(user.uid, 'admin');
    res.json({ user, token });
    return;
  }

  const db = getDb();
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();

  if (envPasscode) {
    if (!passcode || !timingSafeMatch(passcode, envPasscode)) {
      res.status(403).json({ error: 'Invalid administrator passcode.' });
      return;
    }
  } else {
    const existingHash = getMetaValue('admin_passcode_hash');
    const adminCountRow = db
      .prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'")
      .get() as { count: number };

    if (adminCountRow.count === 0 && !existingHash) {
      if (passcode.length < 8 || passcode.length > 128) {
        res.status(400).json({
          error: 'Please set an administrator passcode of at least 8 characters for initial setup.',
        });
        return;
      }
      setMetaValue('admin_passcode_hash', hashPassword(passcode));
    } else if (existingHash) {
      if (!passcode || !verifyPassword(passcode, existingHash)) {
        res.status(403).json({ error: 'Invalid administrator passcode.' });
        return;
      }
    } else {
      res.status(403).json({ error: 'Administrator role has already been claimed.' });
      return;
    }
  }

  db.prepare("UPDATE users SET role = 'admin' WHERE uid = ?").run(user.uid);
  const updatedUser = { ...user, role: 'admin' as const };
  const token = signSessionToken(updatedUser.uid, 'admin');
  res.json({ user: updatedUser, token });
});

adminRouter.get('/products', requireAuth, requireAdmin, (_req, res: Response) => {
  const db = getDb();
  const rows = db
    .prepare(
      `
      SELECT id, name, brand, manufacturer, category, description, image_url,
             batch_number, registration_status, evidence_note, created_at, updated_at
      FROM products
      ORDER BY updated_at DESC
    `,
    )
    .all() as Array<{
    id: string;
    name: string;
    brand: string;
    manufacturer: string;
    category: string;
    description: string;
    image_url: string;
    batch_number: string | null;
    registration_status: string;
    evidence_note: string | null;
    created_at: string;
    updated_at: string;
  }>;

  const products: ProductRecord[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    brand: row.brand,
    manufacturer: row.manufacturer,
    category: row.category,
    description: row.description,
    imageUrl: row.image_url,
    batchNumber: row.batch_number,
    registrationStatus: row.registration_status as ProductRegistrationStatus,
    evidenceNote: row.evidence_note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));

  res.json({ products });
});

adminRouter.post('/products', requireAuth, requireAdmin, (req, res: Response) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const brand = typeof req.body?.brand === 'string' ? req.body.brand.trim() : '';
  const manufacturer =
    typeof req.body?.manufacturer === 'string' ? req.body.manufacturer.trim() : '';
  const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  const batchNumber =
    typeof req.body?.batchNumber === 'string' && req.body.batchNumber.trim()
      ? req.body.batchNumber.trim().slice(0, 64)
      : null;
  const rawImageUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : '';
  const imageUrl = isSafeImageUrl(rawImageUrl)
    ? rawImageUrl
    : '/src/assets/images/hero_inspection_showcase_1795861611258.jpg';
  const registrationStatus: ProductRegistrationStatus =
    req.body?.registrationStatus === 'inactive' ||
    req.body?.registrationStatus === 'counterfeit_confirmed'
      ? req.body.registrationStatus
      : 'active';
  const evidenceNote =
    typeof req.body?.evidenceNote === 'string' && req.body.evidenceNote.trim()
      ? req.body.evidenceNote.trim().slice(0, 500)
      : null;

  if (name.length < 2 || name.length > 120) {
    res.status(400).json({ error: 'Product name must be between 2 and 120 characters.' });
    return;
  }
  if (brand.length < 2 || brand.length > 80) {
    res.status(400).json({ error: 'Brand name must be between 2 and 80 characters.' });
    return;
  }
  if (manufacturer.length < 2 || manufacturer.length > 100) {
    res.status(400).json({ error: 'Manufacturer name must be between 2 and 100 characters.' });
    return;
  }
  if (!category || category.length > 60) {
    res.status(400).json({ error: 'Category is required (max 60 characters).' });
    return;
  }

  const now = new Date().toISOString();
  const id = `prod_${crypto.randomUUID().slice(0, 12)}`;
  const db = getDb();

  db.prepare(
    `
    INSERT INTO products (
      id, name, brand, manufacturer, category, description, image_url,
      batch_number, registration_status, evidence_note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    id,
    name,
    brand,
    manufacturer,
    category,
    description.slice(0, 600),
    imageUrl,
    batchNumber,
    registrationStatus,
    evidenceNote,
    now,
    now,
  );

  const product: ProductRecord = {
    id,
    name,
    brand,
    manufacturer,
    category,
    description: description.slice(0, 600),
    imageUrl,
    batchNumber,
    registrationStatus,
    evidenceNote,
    createdAt: now,
    updatedAt: now,
  };

  res.status(201).json({ product });
});

adminRouter.patch('/products/:id', requireAuth, requireAdmin, (req, res: Response) => {
  const id = String(req.params.id || '').trim();
  const db = getDb();
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as
    | {
        id: string;
        name: string;
        brand: string;
        manufacturer: string;
        category: string;
        description: string;
        image_url: string;
        batch_number: string | null;
        registration_status: string;
        evidence_note: string | null;
        created_at: string;
      }
    | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const name =
    typeof req.body?.name === 'string' && req.body.name.trim()
      ? req.body.name.trim().slice(0, 120)
      : existing.name;
  const brand =
    typeof req.body?.brand === 'string' && req.body.brand.trim()
      ? req.body.brand.trim().slice(0, 80)
      : existing.brand;
  const manufacturer =
    typeof req.body?.manufacturer === 'string' && req.body.manufacturer.trim()
      ? req.body.manufacturer.trim().slice(0, 100)
      : existing.manufacturer;
  const category =
    typeof req.body?.category === 'string' && req.body.category.trim()
      ? req.body.category.trim().slice(0, 60)
      : existing.category;
  const description =
    typeof req.body?.description === 'string'
      ? req.body.description.trim().slice(0, 600)
      : existing.description;
  const batchNumber =
    req.body?.batchNumber === null
      ? null
      : typeof req.body?.batchNumber === 'string'
        ? req.body.batchNumber.trim().slice(0, 64) || null
        : existing.batch_number;
  const imageUrl =
    typeof req.body?.imageUrl === 'string' && isSafeImageUrl(req.body.imageUrl.trim())
      ? req.body.imageUrl.trim()
      : existing.image_url;
  const registrationStatus: ProductRegistrationStatus =
    req.body?.registrationStatus === 'active' ||
    req.body?.registrationStatus === 'inactive' ||
    req.body?.registrationStatus === 'counterfeit_confirmed'
      ? req.body.registrationStatus
      : (existing.registration_status as ProductRegistrationStatus);
  const evidenceNote =
    req.body?.evidenceNote === null
      ? null
      : typeof req.body?.evidenceNote === 'string'
        ? req.body.evidenceNote.trim().slice(0, 500) || null
        : existing.evidence_note;

  const updatedAt = new Date().toISOString();

  db.prepare(
    `
    UPDATE products
    SET name = ?, brand = ?, manufacturer = ?, category = ?, description = ?,
        image_url = ?, batch_number = ?, registration_status = ?, evidence_note = ?, updated_at = ?
    WHERE id = ?
  `,
  ).run(
    name,
    brand,
    manufacturer,
    category,
    description,
    imageUrl,
    batchNumber,
    registrationStatus,
    evidenceNote,
    updatedAt,
    id,
  );

  res.json({
    product: {
      id,
      name,
      brand,
      manufacturer,
      category,
      description,
      imageUrl,
      batchNumber,
      registrationStatus,
      evidenceNote,
      createdAt: existing.created_at,
      updatedAt,
    },
  });
});

adminRouter.delete('/products/:id', requireAuth, requireAdmin, (req, res: Response) => {
  const id = String(req.params.id || '').trim();
  const db = getDb();
  const info = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ deleted: true, id });
});

adminRouter.get('/codes', requireAuth, requireAdmin, (_req, res: Response) => {
  const db = getDb();
  const rows = db
    .prepare(
      `
      SELECT
        sc.id, sc.product_id, sc.code_masked, sc.qr_identifier, sc.status,
        sc.max_verifications, sc.created_at, sc.revoked_at,
        p.name AS product_name,
        (SELECT COUNT(*) FROM verification_records vr WHERE vr.code_id = sc.id) AS verification_count
      FROM security_codes sc
      INNER JOIN products p ON p.id = sc.product_id
      ORDER BY sc.created_at DESC
    `,
    )
    .all() as Array<{
    id: string;
    product_id: string;
    product_name: string;
    code_masked: string;
    qr_identifier: string;
    status: string;
    max_verifications: number;
    verification_count: number;
    created_at: string;
    revoked_at: string | null;
  }>;

  const codes: SecurityCodeSummary[] = rows.map((row) => ({
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    codeMasked: row.code_masked,
    qrIdentifier: row.qr_identifier,
    status: row.status as SecurityCodeStatus,
    maxVerifications: row.max_verifications,
    verificationCount: row.verification_count,
    createdAt: row.created_at,
    revokedAt: row.revoked_at,
  }));

  res.json({ codes });
});

adminRouter.post('/codes', requireAuth, requireAdmin, (req, res: Response) => {
  const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
  const customCode = typeof req.body?.customCode === 'string' ? req.body.customCode.trim().toUpperCase() : '';
  const maxVerificationsRaw = Number(req.body?.maxVerifications ?? 10);
  const maxVerifications = Number.isFinite(maxVerificationsRaw)
    ? Math.max(1, Math.min(1000, Math.floor(maxVerificationsRaw)))
    : 10;

  const db = getDb();
  const product = db.prepare('SELECT id, name FROM products WHERE id = ?').get(productId) as
    | { id: string; name: string }
    | undefined;

  if (!product) {
    res.status(404).json({ error: 'Selected product was not found.' });
    return;
  }

  let plaintextCode = customCode;
  if (!plaintextCode) {
    const partA = crypto.randomBytes(2).toString('hex').toUpperCase();
    const partB = crypto.randomBytes(2).toString('hex').toUpperCase();
    const partC = crypto.randomBytes(2).toString('hex').toUpperCase();
    plaintextCode = `TC-${partA}-${partB}-${partC}`;
  } else if (plaintextCode.length < 6 || plaintextCode.length > 64 || !/^[A-Z0-9\-_]+$/.test(plaintextCode)) {
    res.status(400).json({
      error: 'Custom security code must be 6–64 alphanumeric characters (A-Z, 0-9, -, _).',
    });
    return;
  }

  const qrIdentifier = `TCQR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const codeHash = hashCodeWithPepper(plaintextCode);
  const codeMasked = maskCode(plaintextCode);
  const id = `code_${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date().toISOString();

  try {
    db.prepare(
      `
      INSERT INTO security_codes (
        id, product_id, code_hash, code_masked, qr_identifier, status, max_verifications, created_at, revoked_at
      ) VALUES (?, ?, ?, ?, ?, 'active', ?, ?, NULL)
    `,
    ).run(id, product.id, codeHash, codeMasked, qrIdentifier, maxVerifications, now);
  } catch {
    res.status(409).json({ error: 'A security code with that identifier already exists.' });
    return;
  }

  res.status(201).json({
    plaintextCode,
    code: {
      id,
      productId: product.id,
      productName: product.name,
      codeMasked,
      qrIdentifier,
      status: 'active' as const,
      maxVerifications,
      verificationCount: 0,
      createdAt: now,
      revokedAt: null,
    },
  });
});

adminRouter.patch('/codes/:id', requireAuth, requireAdmin, (req, res: Response) => {
  const id = String(req.params.id || '').trim();
  const status: SecurityCodeStatus | undefined =
    req.body?.status === 'active' ||
    req.body?.status === 'revoked' ||
    req.body?.status === 'counterfeit'
      ? req.body.status
      : undefined;

  if (!status) {
    res.status(400).json({ error: 'Valid code status (active, revoked, or counterfeit) is required.' });
    return;
  }

  const db = getDb();
  const revokedAt = status === 'active' ? null : new Date().toISOString();
  const info = db
    .prepare('UPDATE security_codes SET status = ?, revoked_at = ? WHERE id = ?')
    .run(status, revokedAt, id);

  if (info.changes === 0) {
    res.status(404).json({ error: 'Security code record not found.' });
    return;
  }

  res.json({ id, status, revokedAt });
});

adminRouter.get('/verifications', requireAuth, requireAdmin, (_req, res: Response) => {
  const db = getDb();
  const rows = db
    .prepare(
      `
      SELECT
        vr.id, vr.product_id, vr.method, vr.status, vr.title, vr.reason,
        vr.code_reference, vr.risk_signals, vr.created_at,
        p.name AS product_name, p.brand AS product_brand, p.image_url AS product_image
      FROM verification_records vr
      LEFT JOIN products p ON p.id = vr.product_id
      ORDER BY vr.created_at DESC
      LIMIT 100
    `,
    )
    .all() as Array<{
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

  res.json({
    records: rows.map((row) => ({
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
    })),
  });
});
