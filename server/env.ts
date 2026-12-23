import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB
const DEFAULT_SIGNED_URL_TTL_SECONDS = 300; // 5 minutes for private admin review
const DEFAULT_APPROVED_URL_TTL_SECONDS = 900; // 15 minutes for verified public papers

function parsePositiveInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return fallback;
  return parsed;
}

export const serverEnv = {
  port: parsePositiveInt(process.env.PORT, 3000, 1, 65535),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  supabaseUrl: (process.env.SUPABASE_URL ?? '').trim(),
  supabaseAnonKey: (process.env.SUPABASE_ANON_KEY ?? '').trim(),
  supabaseServiceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim(),
  pendingBucket: (process.env.SUPABASE_PENDING_BUCKET ?? 'papervault-pending').trim() || 'papervault-pending',
  approvedBucket: (process.env.SUPABASE_APPROVED_BUCKET ?? 'papervault-approved').trim() || 'papervault-approved',
  maxPdfBytes: parsePositiveInt(process.env.PDF_MAX_BYTES, DEFAULT_MAX_PDF_BYTES, 1024, 50 * 1024 * 1024),
  signedUrlTtlSeconds: parsePositiveInt(process.env.SIGNED_URL_TTL_SECONDS, DEFAULT_SIGNED_URL_TTL_SECONDS, 60, 3600),
  approvedUrlTtlSeconds: parsePositiveInt(process.env.APPROVED_URL_TTL_SECONDS, DEFAULT_APPROVED_URL_TTL_SECONDS, 60, 3600),
};

export function isSupabaseStorageConfigured(): boolean {
  return Boolean(
    serverEnv.supabaseUrl &&
      serverEnv.supabaseAnonKey &&
      serverEnv.supabaseServiceRoleKey &&
      serverEnv.supabaseUrl.startsWith('https://')
  );
}
