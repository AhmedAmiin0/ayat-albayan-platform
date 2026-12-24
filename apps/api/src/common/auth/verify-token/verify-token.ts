import { isUserRole, type Permission, type UserRole } from '@ab/catalog';
import { createRemoteJWKSet, decodeProtectedHeader, jwtVerify, type JWTVerifyGetKey } from 'jose';

export type Role = UserRole;

export interface AuthUser {
  id: string;
  email: string | null;
  /** From the `user_role` claim added by public.custom_access_token_hook; null until a profile exists. */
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

interface VerifierOptions {
  supabaseUrl: string;
  /** Legacy HS256 secret. Asymmetric keys (ES256/RS256) are verified via the project JWKS. */
  jwtSecret?: string;
  /** Injected in tests; defaults to the project's /.well-known/jwks.json. */
  jwks?: JWTVerifyGetKey;
}

function toRole(value: unknown): Role | null {
  return isUserRole(value) ? value : null;
}

/** Builds a Supabase access-token verifier. Throws on invalid/expired tokens. */
export function createTokenVerifier(opts: VerifierOptions) {
  const issuer = `${opts.supabaseUrl}/auth/v1`;
  const jwks = opts.jwks ?? createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
  const secret = opts.jwtSecret ? new TextEncoder().encode(opts.jwtSecret) : undefined;

  return async (token: string): Promise<AuthUser> => {
    const { alg } = decodeProtectedHeader(token);
    const verifyOpts = { issuer, audience: 'authenticated' };
    const { payload } =
      alg === 'HS256'
        ? await jwtVerify(token, secret ?? failNoSecret(), verifyOpts)
        : await jwtVerify(token, jwks, verifyOpts);
    if (!payload.sub) throw new Error('token has no subject');
    const email = typeof payload['email'] === 'string' ? payload['email'] : null;
    const sessionId = typeof payload['session_id'] === 'string' ? payload['session_id'] : null;
    return { id: payload.sub, email, role: toRole(payload['user_role']), sessionId };
  };
}

function failNoSecret(): never {
  throw new Error('HS256 token received but SUPABASE_JWT_SECRET is not set');
}
