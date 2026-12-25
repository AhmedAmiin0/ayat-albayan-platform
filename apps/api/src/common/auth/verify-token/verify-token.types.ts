import type { Permission, UserRole } from '@ab/catalog';
import type { JWTVerifyGetKey } from 'jose';

export type Role = UserRole;

export interface AuthUser {
  id: string;
  email: string | null;
  /** The `user_role` claim of public.custom_access_token_hook; null until a profile exists. */
  role: Role | null;
  /** The token's `session_id` (auth.sessions): a device's push registration is bound to it. */
  sessionId?: string | null;
  /** Effective permissions, set by the AuthGuard from the user's role (never from the token). */
  permissions?: readonly Permission[];
  /** profiles.is_test, set by the AuthGuard from the database (never from the token); docs/56. */
  isTest?: boolean;
  /** Only the server's restricted credential verifier sets this flag. */
  mcp?: true;
}

/** An issuer beside the project's own: its tokens count only with its own asymmetric keys. */
export interface TrustedIssuer {
  issuer: string;
  keys: JWTVerifyGetKey;
}

export interface VerifierOptions {
  supabaseUrl: string;
  /** Legacy HS256 secret, for the own issuer alone; asymmetric keys come from `jwks`. */
  jwtSecret?: string;
  /** The own issuer's key list; defaults to the project's /.well-known/jwks.json. */
  jwks?: JWTVerifyGetKey;
  others?: readonly TrustedIssuer[];
}
