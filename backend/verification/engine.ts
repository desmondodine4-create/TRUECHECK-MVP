import crypto from 'node:crypto';
import { getDb, hashCodeWithPepper, maskCode } from '../config/db.ts';
import type {
  ProductRecord,
  VerificationMethod,
  VerificationResult,
  VerificationStatus,
} from '../../src/types/truecheck.ts';

interface JoinedCodeRow {
  code_id: string;
  product_id: string;
  code_masked: string;
  qr_identifier: string;
  code_status: string;
  max_verifications: number;
  revoked_at: string | null;
  p_id: string;
  p_name: string;
  p_brand: string;
  p_manufacturer: string;
  p_category: string;
  p_description: string;
  p_image_url: string;
  p_batch_number: string | null;
  p_registration_status: string;
  p_evidence_note: string | null;
  p_created_at: string;
  p_updated_at: string;
}

export function extractIdentifierFromInput(rawInput: string): {
  identifier: string;
  wasUrl: boolean;
  externalDomain: string | null;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { identifier: '', wasUrl: false, externalDomain: null };
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const paramCode =
        parsed.searchParams.get('code') ||
        parsed.searchParams.get('id') ||
        parsed.searchParams.get('qr') ||
        parsed.searchParams.get('token');

      if (paramCode && paramCode.trim()) {
        return {
          identifier: paramCode.trim().toUpperCase(),
          wasUrl: true,
          externalDomain: parsed.hostname,
        };
      }

      const segments = parsed.pathname.split('/').filter(Boolean);
      const lastSegment = segments[segments.length - 1] ?? '';
      return {
        identifier: lastSegment.trim().toUpperCase(),
        wasUrl: true,
        externalDomain: parsed.hostname,
      };
    } catch {
      return { identifier: '', wasUrl: true, externalDomain: null };
    }
  }

  return {
    identifier: trimmed.toUpperCase(),
    wasUrl: false,
    externalDomain: null,
  };
}

function mapProduct(row: JoinedCodeRow): ProductRecord {
  return {
    id: row.p_id,
    name: row.p_name,
    brand: row.p_brand,
    manufacturer: row.p_manufacturer,
    category: row.p_category,
    description: row.p_description,
    imageUrl: row.p_image_url,
    batchNumber: row.p_batch_number,
    registrationStatus:
      row.p_registration_status === 'counterfeit_confirmed'
        ? 'counterfeit_confirmed'
        : row.p_registration_status === 'inactive'
          ? 'inactive'
          : 'active',
    evidenceNote: row.p_evidence_note,
    createdAt: row.p_created_at,
    updatedAt: row.p_updated_at,
  };
}

export function verifyProductIdentifier(params: {
  rawInput: string;
  method: VerificationMethod;
  userId?: string | null;
}): VerificationResult {
  const db = getDb();
  const { identifier, wasUrl, externalDomain } = extractIdentifierFromInput(params.rawInput);
  const now = new Date().toISOString();
  const verificationId = `ver_${crypto.randomUUID()}`;

  if (!identifier || identifier.length < 4 || identifier.length > 128) {
    throw new Error('Please provide a valid security code or QR identifier (4 to 128 characters).');
  }

  if (!/^[A-Z0-9\-_.:/]+$/.test(identifier)) {
    throw new Error('Identifier contains unsupported characters.');
  }

  const codeHash = hashCodeWithPepper(identifier);

  const row = db
    .prepare(
      `
      SELECT
        sc.id AS code_id,
        sc.product_id AS product_id,
        sc.code_masked AS code_masked,
        sc.qr_identifier AS qr_identifier,
        sc.status AS code_status,
        sc.max_verifications AS max_verifications,
        sc.revoked_at AS revoked_at,
        p.id AS p_id,
        p.name AS p_name,
        p.brand AS p_brand,
        p.manufacturer AS p_manufacturer,
        p.category AS p_category,
        p.description AS p_description,
        p.image_url AS p_image_url,
        p.batch_number AS p_batch_number,
        p.registration_status AS p_registration_status,
        p.evidence_note AS p_evidence_note,
        p.created_at AS p_created_at,
        p.updated_at AS p_updated_at
      FROM security_codes sc
      INNER JOIN products p ON p.id = sc.product_id
      WHERE sc.code_hash = ? OR UPPER(sc.qr_identifier) = ?
      LIMIT 1
    `,
    )
    .get(codeHash, identifier) as JoinedCodeRow | undefined;

  const maskedRef = row ? row.code_masked : maskCode(identifier);

  let status: VerificationStatus = 'UNVERIFIED';
  let title = 'Unable to Verify This Product';
  let explanation =
    'This identifier was not found in TRUECHECK trusted records. Unable to verify does not automatically mean the product is counterfeit.';
  const reasons: string[] = [];
  const recommendations: string[] = [];
  let product: ProductRecord | null = null;
  let scanCount = 0;
  let duplicateAlert = false;

  if (!row) {
    reasons.push('Security code or QR identifier is not registered in the TRUECHECK database.');
    if (wasUrl && externalDomain) {
      reasons.push(
        `QR payload contained a URL (${externalDomain}); TRUECHECK extracted the identifier safely without redirecting you.`,
      );
    }
    recommendations.push(
      'Double-check the security code characters on the packaging label.',
      'Confirm whether the brand or batch uses TRUECHECK verification.',
      'Use AI Product Photo Inspection to inspect packaging details and labeling.',
    );
  } else {
    product = mapProduct(row);

    const priorCountRow = db
      .prepare('SELECT COUNT(*) as count FROM verification_records WHERE code_id = ?')
      .get(row.code_id) as { count: number };
    scanCount = priorCountRow.count + 1;

    if (
      row.code_status === 'counterfeit' ||
      row.p_registration_status === 'counterfeit_confirmed'
    ) {
      status = 'FAKE';
      title = 'Confirmed Counterfeit';
      explanation =
        'Authorized manufacturer or administrator evidence confirms that this product code or batch is associated with counterfeit goods.';
      if (row.p_evidence_note) {
        reasons.push(row.p_evidence_note);
      } else {
        reasons.push('This security code has been confirmed counterfeit in trusted records.');
      }
      recommendations.push(
        'Do not consume, apply, or use this product.',
        'Retain the packaging and purchase receipt as evidence.',
        'Contact the manufacturer and report the seller immediately.',
      );
    } else if (row.p_registration_status === 'inactive') {
      status = 'UNVERIFIED';
      title = 'Unable to Verify This Product';
      explanation =
        'The product record linked to this identifier is currently inactive or pending manufacturer confirmation. Unable to verify does not automatically mean counterfeit.';
      reasons.push('Product registration status is inactive in trusted records.');
      recommendations.push(
        'Confirm the seller and batch number directly with the manufacturer.',
        'Inspect packaging seals carefully before using the product.',
      );
    } else if (row.code_status === 'revoked') {
      status = 'SUSPICIOUS';
      title = 'Warning — Further Verification Recommended';
      explanation =
        'This security code was previously revoked or flagged for irregular activity and requires caution.';
      reasons.push(
        row.revoked_at
          ? `Security code was revoked on ${new Date(row.revoked_at).toLocaleDateString()}.`
          : 'Security code has been revoked in the registry.',
      );
      if (wasUrl && externalDomain) {
        reasons.push(
          `QR payload referenced external domain (${externalDomain}); no automatic redirect was performed.`,
        );
      }
      recommendations.push(
        'Inspect the physical packaging and tamper-evident seal carefully.',
        'Verify the seller is an authorized retailer.',
        'Contact the manufacturer with the batch number before using the product.',
      );
    } else if (scanCount > row.max_verifications) {
      status = 'SUSPICIOUS';
      duplicateAlert = true;
      title = 'Warning — Further Verification Recommended';
      explanation =
        'This security code has exceeded the expected verification threshold, which may indicate a duplicated or shared label.';
      reasons.push(
        `Unusual repeated verification detected (${scanCount} checks recorded; normal threshold is ${row.max_verifications}).`,
      );
      recommendations.push(
        'Check whether the security seal was previously opened or tampered with.',
        'Confirm the seller is an authorized distributor.',
        'Contact the manufacturer to confirm batch authenticity.',
      );
    } else {
      status = 'REAL';
      title = 'Product Verified';
      explanation = 'Trusted verification records support the authenticity of this product.';
      reasons.push(
        'Security identifier matches an active, registered product record.',
        `Manufacturer "${row.p_manufacturer}" is registered for this batch.`,
      );
      if (wasUrl && externalDomain) {
        reasons.push(`QR payload was safely validated without external redirection.`);
      }
      recommendations.push(
        'Inspect the physical tamper seal to ensure it remains intact.',
        'Keep a record of your verification in your TRUECHECK history if desired.',
      );
    }
  }

  db.prepare(
    `
    INSERT INTO verification_records (
      id, user_id, product_id, code_id, method, status, title, reason, code_reference, risk_signals, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    verificationId,
    params.userId ?? null,
    row?.product_id ?? null,
    row?.code_id ?? null,
    params.method,
    status,
    title,
    reasons.join(' '),
    maskedRef,
    JSON.stringify(reasons),
    now,
  );

  return {
    verificationId,
    status,
    title,
    explanation,
    reasons,
    recommendations,
    method: params.method,
    codeReference: maskedRef,
    verifiedAt: now,
    scanCount,
    product,
    checks: {
      productFound: Boolean(row),
      codeFound: Boolean(row),
      codeActive: Boolean(row && row.code_status === 'active' && row.p_registration_status === 'active'),
      manufacturerRegistered: Boolean(row?.p_manufacturer),
      duplicateAlert,
    },
  };
}
