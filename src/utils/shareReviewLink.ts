/**
 * Zero-backend read-only client review share link codec (#review=<base64url>).
 * Supports strict size limits, schema validation, and explicit unhappy-path errors.
 */

export interface ShareReviewPayload {
  v: 1;
  brandId: string;
  brandName: string;
  subtitle: string;
  approvalStatus: 'pending' | 'approved' | 'changes-requested';
  tm3Applicant: string;
  tm3MarkTitle: string;
  niceClasses: number[];
  preflightPass: number;
  preflightTotal: number;
  primaryHex: string;
  accentHex: string;
  sharedAt: string;
  note?: string;
}

export const MAX_SHARE_TOKEN_LENGTH = 8192;

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(token: string): Uint8Array {
  if (!/^[A-Za-z0-9\-_]+$/.test(token)) {
    throw new Error('Review link contains invalid base64url characters.');
  }
  const padded = token.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const b64 = padded + '='.repeat(padLen);

  if (typeof atob === 'function') {
    const binary = atob(b64);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  }
  return new Uint8Array(Buffer.from(b64, 'base64'));
}

export function encodeReviewToken(payload: ShareReviewPayload): string {
  if (!payload.brandId || !payload.brandName?.trim()) {
    throw new Error('Review link requires a valid brandId and brandName.');
  }
  const json = JSON.stringify({
    ...payload,
    v: 1,
    brandName: payload.brandName.slice(0, 80),
    subtitle: (payload.subtitle ?? '').slice(0, 120),
    note: payload.note ? payload.note.slice(0, 280) : undefined,
  });
  const bytes = new TextEncoder().encode(json);
  const token = toBase64Url(bytes);
  if (token.length > MAX_SHARE_TOKEN_LENGTH) {
    throw new Error(
      `Review link payload exceeds maximum length (${token.length} > ${MAX_SHARE_TOKEN_LENGTH}).`
    );
  }
  return token;
}

export function buildShareReviewUrl(baseUrl: string, payload: ShareReviewPayload): string {
  const cleanBase = baseUrl.split('#')[0];
  const token = encodeReviewToken(payload);
  return `${cleanBase}#review=${token}`;
}

export type DecodeReviewResult =
  | { ok: true; payload: ShareReviewPayload }
  | { ok: false; error: string };

export function decodeReviewToken(rawToken: string): DecodeReviewResult {
  const token = (rawToken ?? '').trim().replace(/^#?review=/, '');
  if (!token) {
    return { ok: false, error: 'Review link token is empty.' };
  }
  if (token.length > MAX_SHARE_TOKEN_LENGTH) {
    return { ok: false, error: 'Review link token is too large and was rejected.' };
  }
  try {
    const bytes = fromBase64Url(token);
    const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const parsed = JSON.parse(json) as Partial<ShareReviewPayload>;

    if (parsed.v !== 1 || typeof parsed.brandId !== 'string' || typeof parsed.brandName !== 'string') {
      return { ok: false, error: 'Review link schema is unsupported or incomplete.' };
    }
    if (!['pending', 'approved', 'changes-requested'].includes(String(parsed.approvalStatus))) {
      return { ok: false, error: 'Review link approval status is invalid.' };
    }
    const safeClasses = Array.isArray(parsed.niceClasses)
      ? parsed.niceClasses.filter((n) => typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= 45)
      : [];

    return {
      ok: true,
      payload: {
        v: 1,
        brandId: parsed.brandId,
        brandName: parsed.brandName,
        subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle : '',
        approvalStatus: parsed.approvalStatus as ShareReviewPayload['approvalStatus'],
        tm3Applicant: typeof parsed.tm3Applicant === 'string' ? parsed.tm3Applicant : 'Guest Studio',
        tm3MarkTitle: typeof parsed.tm3MarkTitle === 'string' ? parsed.tm3MarkTitle : parsed.brandName,
        niceClasses: safeClasses,
        preflightPass: typeof parsed.preflightPass === 'number' ? parsed.preflightPass : 0,
        preflightTotal: typeof parsed.preflightTotal === 'number' ? parsed.preflightTotal : 0,
        primaryHex: typeof parsed.primaryHex === 'string' ? parsed.primaryHex : '#11181C',
        accentHex: typeof parsed.accentHex === 'string' ? parsed.accentHex : '#19E660',
        sharedAt: typeof parsed.sharedAt === 'string' ? parsed.sharedAt : '',
        note: typeof parsed.note === 'string' ? parsed.note : undefined,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Review link could not be decoded.',
    };
  }
}

export function extractReviewTokenFromHash(hash: string): string | null {
  if (!hash || !hash.includes('review=')) return null;
  const match = hash.match(/review=([^&]+)/);
  return match ? match[1] : null;
}
