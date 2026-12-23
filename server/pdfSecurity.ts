import crypto from 'node:crypto';
import path from 'node:path';
import { serverEnv } from './env.ts';

const PDF_MAGIC_HEADER = Buffer.from('%PDF-', 'ascii');
const SAFE_SEGMENT_RE = /[^a-z0-9_-]/g;

export interface PdfValidationResult {
  ok: boolean;
  error?: string;
  sha256?: string;
}

export function computeSha256(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function sanitizePathSegment(input: string, fallback: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(SAFE_SEGMENT_RE, '')
    .slice(0, 48);
  return cleaned || fallback;
}

/**
 * Strictly validates an uploaded PDF buffer on the server:
 * - Non-empty and within configured size limit (default 15 MB)
 * - Extension is .pdf and MIME type is application/pdf
 * - Actual binary header starts with %PDF-
 * - Tail region contains %%EOF marker (guards truncated/spoofed files)
 */
export function validatePdfUpload(file: {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}): PdfValidationResult {
  if (!file || !file.buffer || file.buffer.length === 0) {
    return { ok: false, error: 'Uploaded PDF file is empty.' };
  }

  if (file.size > serverEnv.maxPdfBytes || file.buffer.length > serverEnv.maxPdfBytes) {
    const limitMb = Math.round(serverEnv.maxPdfBytes / (1024 * 1024));
    return { ok: false, error: `PDF exceeds the maximum allowed size of ${limitMb} MB.` };
  }

  const ext = path.extname(file.originalname).toLowerCase();
  if (ext !== '.pdf') {
    return { ok: false, error: 'Only .pdf files are accepted.' };
  }

  if (file.mimetype !== 'application/pdf') {
    return { ok: false, error: 'Invalid file MIME type. Expected application/pdf.' };
  }

  if (
    file.buffer.length < PDF_MAGIC_HEADER.length ||
    !file.buffer.subarray(0, PDF_MAGIC_HEADER.length).equals(PDF_MAGIC_HEADER)
  ) {
    return { ok: false, error: 'File content is not a valid PDF document (invalid header).' };
  }

  // Inspect the last 2 KB for the PDF EOF marker
  const tailStart = Math.max(0, file.buffer.length - 2048);
  const tailText = file.buffer.subarray(tailStart).toString('latin1');
  if (!tailText.includes('%%EOF')) {
    return { ok: false, error: 'PDF appears truncated or malformed (missing EOF marker).' };
  }

  return {
    ok: true,
    sha256: computeSha256(file.buffer),
  };
}

/**
 * Discards the user-supplied filename completely to prevent path traversal,
 * null bytes, or Unicode spoofing. Generates a collision-resistant unique path.
 */
export function generateSafePendingPath(userId: string, examYear: number, sha256: string): string {
  const safeUser = sanitizePathSegment(userId, 'user');
  const safeYear = String(Math.min(2100, Math.max(1990, examYear)));
  const hashPrefix = sha256.slice(0, 12);
  return `${safeUser}/${safeYear}/${hashPrefix}-${crypto.randomUUID()}.pdf`;
}

export function generateSafeApprovedPath(categoryId: string, examYear: number, sha256: string): string {
  const safeCategory = sanitizePathSegment(categoryId, 'general');
  const safeYear = String(Math.min(2100, Math.max(1990, examYear)));
  const hashPrefix = sha256.slice(0, 12);
  return `approved/${safeCategory}/${safeYear}/${hashPrefix}-${crypto.randomUUID()}.pdf`;
}

export function sanitizeDisplayFilename(originalName: string): string {
  const base = path.basename(originalName).replace(/[^\w.\- ]+/g, '_').trim();
  const capped = base.slice(0, 120);
  if (!capped) return 'document.pdf';
  return capped.toLowerCase().endsWith('.pdf') ? capped : `${capped}.pdf`;
}

export function buildDownloadFilename(subjectCode: string, examYear: number): string {
  const code = sanitizePathSegment(subjectCode, 'paper').toUpperCase();
  return `PAPERVAULT-${code}-${examYear}.pdf`;
}

export function generateSubmissionReference(examYear: number): string {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `PV-SUB-${examYear}-${rand}`;
}

export function generatePaperCode(categoryId: string, subjectCode: string, examYear: number): string {
  const cat = sanitizePathSegment(categoryId, 'ap').slice(0, 3).toUpperCase();
  const code = sanitizePathSegment(subjectCode, 'doc').slice(0, 8).toUpperCase();
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `PV-${cat}-${code}-${examYear}-${rand}`;
}

export function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function mapStorageError(err: unknown): { status: number; message: string } {
  const message =
    err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
      ? err.message
      : '';
  const lower = message.toLowerCase();

  if (lower.includes('payload too large') || lower.includes('maximum allowed size') || lower.includes('413')) {
    return {
      status: 413,
      message: `PDF exceeds the configured storage file size limit (${Math.round(serverEnv.maxPdfBytes / (1024 * 1024))} MB).`,
    };
  }
  if (lower.includes('quota') || lower.includes('insufficient storage') || lower.includes('storage limit')) {
    return {
      status: 507,
      message: 'Storage capacity limit reached. Please contact an administrator before uploading more files.',
    };
  }
  if (lower.includes('already exists') || lower.includes('duplicate')) {
    return {
      status: 409,
      message: 'A file with the same storage path or content already exists.',
    };
  }
  return {
    status: 502,
    message: 'Storage service could not complete the request. Please try again later.',
  };
}
