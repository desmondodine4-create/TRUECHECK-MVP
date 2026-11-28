import crypto from 'node:crypto';
import { GoogleGenAI, Type } from '@google/genai';
import { getDb } from '../config/db.ts';
import type { AiAssessment, AiInspectionResult } from '../../src/types/truecheck.ts';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

function validateImageBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12 || buffer.length > MAX_IMAGE_BYTES) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

const ASSESSMENT_LABELS: Record<AiAssessment, string> = {
  NO_OBVIOUS_ISSUES: 'No Obvious Visual Warning Signs Detected',
  POTENTIAL_INCONSISTENCIES: 'Potential Visual Inconsistencies Detected',
  UNABLE_TO_ASSESS: 'Unable to Assess Adequately',
};

export async function inspectProductPhoto(params: {
  imageBase64: string;
  mimeType: string;
  productHint?: string;
  userId?: string | null;
}): Promise<AiInspectionResult> {
  if (!ALLOWED_MIME_TYPES.has(params.mimeType)) {
    throw new Error('Unsupported image format. Please upload a JPEG, PNG, or WebP photograph.');
  }

  const cleanedBase64 = params.imageBase64.replace(/^data:[^;]+;base64,/, '').trim();
  if (!cleanedBase64) {
    throw new Error('Image data is empty.');
  }

  const imageBuffer = Buffer.from(cleanedBase64, 'base64');
  if (!validateImageBytes(imageBuffer, params.mimeType)) {
    throw new Error('Invalid or oversized image file (maximum size is 5 MB).');
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Gemini AI inspection is not configured on the server (GEMINI_API_KEY is missing).',
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const hintText = params.productHint?.trim()
    ? `User provided context about this item: "${params.productHint.trim().slice(0, 200)}".`
    : 'No product name or brand hint was provided.';

  const systemInstruction = `You are a cautious product packaging visual inspection assistant for TRUECHECK.
Analyze the submitted photograph for visible packaging, labeling, typography, print quality, logo consistency, spelling mistakes, seal integrity, or missing regulatory/product details.
CRITICAL RULES:
1. Visual inspection alone CANNOT confirm whether a product is authentic or counterfeit.
2. NEVER declare a product definitively "REAL", "AUTHENTIC", "GENUINE", or "FAKE"/"CONFIRMED COUNTERFEIT".
3. Choose assessment ONLY from:
   - NO_OBVIOUS_ISSUES: Clear photo where packaging, print, and labeling show no obvious visual warning signs, though physical/database verification is still needed.
   - POTENTIAL_INCONSISTENCIES: Noticeable spelling errors, poor print alignment, irregular seals, missing standard markings, or suspicious visual cues that warrant further verification.
   - UNABLE_TO_ASSESS: Image is blurry, cropped, poorly lit, obscured, or does not clearly show a product or packaging.
4. Keep observations factual, grounded strictly in what is visible in the image, and never invent brand claims you cannot verify from the image.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: cleanedBase64,
          },
        },
        {
          text: `Inspect this product photograph carefully. ${hintText} Return structured visual inspection findings.`,
        },
      ],
    },
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          assessment: {
            type: Type.STRING,
            description:
              'Must be one of NO_OBVIOUS_ISSUES, POTENTIAL_INCONSISTENCIES, or UNABLE_TO_ASSESS.',
          },
          summary: {
            type: Type.STRING,
            description: 'Concise 2-3 sentence summary of what is visible in the product image.',
          },
          observations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Factual visual observations about packaging, labels, text, and seals.',
          },
          warningSignals: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Visible irregularities or warning signs, or empty array if none.',
          },
          uncertainty: {
            type: Type.STRING,
            description:
              'Factors affecting visual confidence such as glare, angle, resolution, or lack of reference packaging.',
          },
          limitations: {
            type: Type.STRING,
            description:
              'Clear reminder that AI visual inspection cannot verify internal contents, supply chain provenance, or serial authenticity.',
          },
          recommendedActions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Practical next steps for the consumer.',
          },
        },
        required: [
          'assessment',
          'summary',
          'observations',
          'warningSignals',
          'uncertainty',
          'limitations',
          'recommendedActions',
        ],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('The AI inspection service returned an empty response.');
  }

  let parsed: {
    assessment?: string;
    summary?: string;
    observations?: string[];
    warningSignals?: string[];
    uncertainty?: string;
    limitations?: string;
    recommendedActions?: string[];
  };

  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Unable to parse structured findings from AI inspection response.');
  }

  const assessment: AiAssessment =
    parsed.assessment === 'NO_OBVIOUS_ISSUES' ||
    parsed.assessment === 'POTENTIAL_INCONSISTENCIES' ||
    parsed.assessment === 'UNABLE_TO_ASSESS'
      ? parsed.assessment
      : 'UNABLE_TO_ASSESS';

  const now = new Date().toISOString();
  const inspectionId = `insp_${crypto.randomUUID()}`;

  const result: AiInspectionResult = {
    inspectionId,
    assessment,
    assessmentLabel: ASSESSMENT_LABELS[assessment],
    summary: parsed.summary?.trim() || 'Visual inspection completed.',
    observations: Array.isArray(parsed.observations) ? parsed.observations.slice(0, 8) : [],
    warningSignals: Array.isArray(parsed.warningSignals) ? parsed.warningSignals.slice(0, 8) : [],
    uncertainty:
      parsed.uncertainty?.trim() ||
      'Visual inspection confidence depends on image sharpness, lighting, and visible label angles.',
    limitations:
      parsed.limitations?.trim() ||
      'AI visual inspection is assistive only and cannot independently prove product authenticity or detect sophisticated counterfeits.',
    recommendedActions: Array.isArray(parsed.recommendedActions)
      ? parsed.recommendedActions.slice(0, 6)
      : [
          'Verify the product security code or QR code using TRUECHECK verification.',
          'Confirm the seller is an authorized distributor.',
        ],
    productHint: params.productHint?.trim() ? params.productHint.trim().slice(0, 200) : null,
    createdAt: now,
  };

  const db = getDb();
  db.prepare(
    `
    INSERT INTO ai_inspections (
      id, user_id, product_hint, assessment, summary, observations,
      warning_signals, uncertainty, limitations, recommended_actions, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    result.inspectionId,
    params.userId ?? null,
    result.productHint,
    result.assessment,
    result.summary,
    JSON.stringify(result.observations),
    JSON.stringify(result.warningSignals),
    result.uncertainty,
    result.limitations,
    JSON.stringify(result.recommendedActions),
    result.createdAt,
  );

  return result;
}
