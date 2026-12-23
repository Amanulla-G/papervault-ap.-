import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseStorageConfigured, serverEnv } from './env.ts';

let adminClient: SupabaseClient | null = null;
let authVerifierClient: SupabaseClient | null = null;

/**
 * Returns a server-only Supabase admin client using SUPABASE_SERVICE_ROLE_KEY.
 * Never pass this client or key to browser code.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseStorageConfigured()) return null;
  if (!adminClient) {
    adminClient = createClient(
      serverEnv.supabaseUrl,
      serverEnv.supabaseServiceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }
    );
  }
  return adminClient;
}

/**
 * Returns a stateless anon client used strictly to validate incoming user JWTs.
 */
export function getSupabaseAuthVerifier(): SupabaseClient | null {
  if (!isSupabaseStorageConfigured()) return null;
  if (!authVerifierClient) {
    authVerifierClient = createClient(
      serverEnv.supabaseUrl,
      serverEnv.supabaseAnonKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }
    );
  }
  return authVerifierClient;
}
