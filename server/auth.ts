import type { NextFunction, Request, Response } from 'express';
import { getSupabaseAdmin, getSupabaseAuthVerifier } from './supabase.ts';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: 'student' | 'admin';
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length >= 20 ? token : null;
}

/**
 * Verifies the incoming Supabase access token server-side and loads the user's
 * authoritative role from `public.profiles` (never trusting client JWT metadata).
 */
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const verifier = getSupabaseAuthVerifier();
  const admin = getSupabaseAdmin();

  if (!verifier || !admin) {
    res.status(503).json({
      configured: false,
      error: 'Supabase backend is not configured yet. Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY on the server.',
    });
    return;
  }

  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Sign in to continue.' });
    return;
  }

  try {
    const { data, error } = await verifier.auth.getUser(token);
    if (error || !data?.user) {
      res.status(401).json({ error: 'Invalid or expired authentication token.' });
      return;
    }

    const { data: profile, error: profileError } = await admin
      .from('profiles')
      .select('role, email')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError || !profile) {
      res.status(403).json({ error: 'User profile is missing or inaccessible.' });
      return;
    }

    req.authUser = {
      id: data.user.id,
      email: profile.email || data.user.email || '',
      role: profile.role === 'admin' ? 'admin' : 'student',
    };

    next();
  } catch {
    res.status(401).json({ error: 'Could not verify authentication session.' });
  }
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  await requireAuth(req, res, () => {
    if (req.authUser?.role !== 'admin') {
      res.status(403).json({ error: 'Administrator privileges are required for this action.' });
      return;
    }
    next();
  });
}
