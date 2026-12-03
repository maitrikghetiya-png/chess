import type { NextFunction, Request, Response } from 'express';
import { getSupabaseAdmin } from './supabaseAdmin.ts';

export type AppRole = 'admin' | 'arbiter' | 'viewer';

export interface UserProfileRecord {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
  is_active: boolean;
}

export interface AuthenticatedAdminProfile {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'arbiter';
}

export interface AuthenticatedRequest extends Request {
  adminUser?: AuthenticatedAdminProfile;
}

export interface TokenVerifierDeps {
  verifyBearerToken: (token: string) => Promise<UserProfileRecord | null>;
}

export type RoleCheckOutcome =
  | { allowed: true; user: AuthenticatedAdminProfile }
  | { allowed: false; status: 401 | 403; error: string };

/**
 * Pure RBAC decision helper — never trusts client claims, inspects server-loaded profile only.
 */
export function authorizeProfileForRoles(
  profile: UserProfileRecord | null,
  allowedRoles: readonly ('admin' | 'arbiter')[],
): RoleCheckOutcome {
  if (!profile) {
    return {
      allowed: false,
      status: 403,
      error: 'Forbidden: No active user profile found.',
    };
  }

  if (!profile.is_active) {
    return {
      allowed: false,
      status: 403,
      error: 'Forbidden: Account is deactivated.',
    };
  }

  if (profile.role !== 'admin' && profile.role !== 'arbiter') {
    return {
      allowed: false,
      status: 403,
      error: 'Forbidden: Authorised administrator privileges are required.',
    };
  }

  if (!allowedRoles.includes(profile.role)) {
    return {
      allowed: false,
      status: 403,
      error: `Forbidden: Role "${profile.role}" is not permitted for this action.`,
    };
  }

  return {
    allowed: true,
    user: {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role,
    },
  };
}

const defaultTokenVerifierDeps: TokenVerifierDeps = {
  async verifyBearerToken(token: string): Promise<UserProfileRecord | null> {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      throw new Error('SUPABASE_NOT_CONFIGURED');
    }

    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !userData?.user) {
      return null;
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, email, full_name, role, is_active')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return null;
    }

    return profile as UserProfileRecord;
  },
};

export function createRequireRole(
  allowedRoles: readonly ('admin' | 'arbiter')[],
  deps: TokenVerifierDeps = defaultTokenVerifierDeps,
) {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Unauthorized: Missing Bearer token.' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({ error: 'Unauthorized: Empty Bearer token.' });
      return;
    }

    try {
      const profile = await deps.verifyBearerToken(token);
      if (!profile) {
        res.status(401).json({
          error: 'Unauthorized: Invalid session token or unprovisioned user.',
        });
        return;
      }

      const decision = authorizeProfileForRoles(profile, allowedRoles);
      if (!decision.allowed) {
        res.status(decision.status).json({ error: decision.error });
        return;
      }

      req.adminUser = decision.user;
      next();
    } catch (err) {
      if (err instanceof Error && err.message === 'SUPABASE_NOT_CONFIGURED') {
        res.status(503).json({
          error: 'Supabase server configuration is incomplete. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
        });
        return;
      }
      console.error('Auth verification failed:', err);
      res.status(500).json({ error: 'Authentication verification failed.' });
    }
  };
}

export const requireAdmin = createRequireRole(['admin']);
export const requireArbiterOrAdmin = createRequireRole(['admin', 'arbiter']);
