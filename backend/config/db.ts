import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'truecheck.db');

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      uid TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      account_status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      manufacturer TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      batch_number TEXT,
      registration_status TEXT NOT NULL DEFAULT 'active',
      evidence_note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS security_codes (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      code_hash TEXT UNIQUE NOT NULL,
      code_masked TEXT NOT NULL,
      qr_identifier TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      max_verifications INTEGER NOT NULL DEFAULT 5,
      created_at TEXT NOT NULL,
      revoked_at TEXT,
      FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS verification_records (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      product_id TEXT,
      code_id TEXT,
      method TEXT NOT NULL,
      status TEXT NOT NULL,
      title TEXT NOT NULL,
      reason TEXT NOT NULL,
      code_reference TEXT,
      risk_signals TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(uid) ON DELETE SET NULL,
      FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE SET NULL,
      FOREIGN KEY(code_id) REFERENCES security_codes(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS ai_inspections (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      product_hint TEXT,
      assessment TEXT NOT NULL,
      summary TEXT NOT NULL,
      observations TEXT NOT NULL,
      warning_signals TEXT NOT NULL,
      uncertainty TEXT NOT NULL,
      limitations TEXT NOT NULL,
      recommended_actions TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(uid) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_security_codes_hash ON security_codes(code_hash);
    CREATE INDEX IF NOT EXISTS idx_security_codes_qr ON security_codes(qr_identifier);
    CREATE INDEX IF NOT EXISTS idx_verifications_user ON verification_records(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_verifications_code ON verification_records(code_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_ai_inspections_user ON ai_inspections(user_id, created_at DESC);
  `);

  ensureMetaSecret(db, 'code_pepper');
  ensureMetaSecret(db, 'jwt_secret');
  seedInitialCatalog(db);

  dbInstance = db;
  return db;
}

function ensureMetaSecret(db: DatabaseSync, key: string): string {
  const existing = db.prepare('SELECT value FROM app_meta WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  if (existing?.value) {
    return existing.value;
  }
  const secret = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO app_meta (key, value) VALUES (?, ?)').run(key, secret);
  return secret;
}

export function getMetaValue(key: string): string | null {
  const db = getDb();
  const row = db.prepare('SELECT value FROM app_meta WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? null;
}

export function setMetaValue(key: string, value: string): void {
  const db = getDb();
  db.prepare(
    'INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ).run(key, value);
}

export function hashCodeWithPepper(normalizedCode: string): string {
  const pepper = getMetaValue('code_pepper') ?? '';
  return crypto.createHmac('sha256', pepper).update(normalizedCode).digest('hex');
}

export function maskCode(code: string): string {
  const clean = code.trim().toUpperCase();
  if (clean.length <= 6) {
    return `${clean.slice(0, 2)}••••`;
  }
  return `${clean.slice(0, 4)}-••••-${clean.slice(-4)}`;
}

function seedInitialCatalog(db: DatabaseSync): void {
  const countRow = db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number };
  if (countRow.count > 0) return;

  const now = new Date().toISOString();
  const pepperRow = db.prepare('SELECT value FROM app_meta WHERE key = ?').get('code_pepper') as {
    value: string;
  };
  const pepper = pepperRow.value;
  const hashCode = (code: string) =>
    crypto.createHmac('sha256', pepper).update(code.trim().toUpperCase()).digest('hex');

  const insertProduct = db.prepare(`
    INSERT INTO products (
      id, name, brand, manufacturer, category, description, image_url,
      batch_number, registration_status, evidence_note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertCode = db.prepare(`
    INSERT INTO security_codes (
      id, product_id, code_hash, code_masked, qr_identifier, status, max_verifications, created_at, revoked_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertProduct.run(
    'prod_aura_serum',
    'Aura Botanical Serum 30ml',
    'Aura Botanics',
    'Aura Labs Zurich AG',
    'Skincare & Cosmetics',
    'Cold-pressed jade and green tea facial serum packaged with a tamper-evident neck seal and serialized label.',
    '/src/assets/images/product_serum_authentic_1795861609650.jpg',
    'AB-2026-041',
    'active',
    null,
    now,
    now,
  );
  insertCode.run(
    'code_aura_real',
    'prod_aura_serum',
    hashCode('TC-AURA-8492-REAL'),
    'TC-A-••••-REAL',
    'TCQR-AURA-8492',
    'active',
    25,
    now,
    null,
  );

  insertProduct.run(
    'prod_aura_h7',
    'Aura Sound H7 Wireless Headphones',
    'Aura Sound',
    'Aura Acoustics GmbH',
    'Consumer Electronics',
    'Matte silver over-ear active noise-cancelling headphones with factory shrink-wrap and serialized retail seal.',
    '/src/assets/images/product_headphones_studio_1795861610886.jpg',
    'AS-H7-9920',
    'active',
    null,
    now,
    now,
  );
  insertCode.run(
    'code_h7_real',
    'prod_aura_h7',
    hashCode('TC-H7-5120-REAL'),
    'TC-H-••••-REAL',
    'TCQR-H7-5120',
    'active',
    25,
    now,
    null,
  );
  insertCode.run(
    'code_h7_suspicious',
    'prod_aura_h7',
    hashCode('TC-SUND-3104-FLAG'),
    'TC-S-••••-FLAG',
    'TCQR-SUND-3104',
    'revoked',
    5,
    now,
    now,
  );

  insertProduct.run(
    'prod_immunolift',
    'Immunolift Vitamin C & Zinc (60 Capsules)',
    'Aurora Vitality',
    'Aurora Nutraceuticals Inc.',
    'Health & Supplements',
    'Amber glass dietary supplement container with holographic cap seal and batch traceability label.',
    '/src/assets/images/product_supplement_bottle_1795861610952.jpg',
    'AV-8821-C',
    'counterfeit_confirmed',
    'Authorized manufacturer notice: Batch AV-8821-C serial range was duplicated by unverified distributors. Units bearing this code are confirmed counterfeit.',
    now,
    now,
  );
  insertCode.run(
    'code_vita_fake',
    'prod_immunolift',
    hashCode('TC-VITA-9021-FAKE'),
    'TC-V-••••-FAKE',
    'TCQR-VITA-9021',
    'counterfeit',
    5,
    now,
    now,
  );

  insertProduct.run(
    'prod_vericore_link',
    'VeriCore Secure Link 01',
    'VeriCore',
    'VeriCore Security Systems Ltd.',
    'Security Hardware',
    'Hardware FIDO2 authentication key with tamper-resistant retail box and cryptographic QR seal.',
    '/src/assets/images/hero_inspection_showcase_1795861611258.jpg',
    'VC-01-4402',
    'active',
    null,
    now,
    now,
  );
  insertCode.run(
    'code_vc01_real',
    'prod_vericore_link',
    hashCode('TC-VC01-7731-REAL'),
    'TC-V-••••-REAL',
    'TCQR-VC01-7731',
    'active',
    25,
    now,
    null,
  );
}
