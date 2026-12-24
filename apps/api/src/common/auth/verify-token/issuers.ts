import type { SupabaseEnv } from '@/config/env/env.supabase';
import { createTokenVerifier, keyList } from './verify-token';

/** The verifier of SUPABASE_URL's own issuer and of every one in AUTH_ISSUERS. */
export function tokenVerifierOf(env: SupabaseEnv): ReturnType<typeof createTokenVerifier> {
  const own = `${env.SUPABASE_URL}/auth/v1`;
  const listed = new Map(
    (env.AUTH_ISSUERS ?? []).map(({ issuer, keysUrl }) => [issuer, keyList(keysUrl)] as const),
  );
  const others = [...listed].map(([issuer, keys]) => ({ issuer, keys }));
  return createTokenVerifier({
    supabaseUrl: env.SUPABASE_URL,
    jwtSecret: env.SUPABASE_JWT_SECRET,
    jwks: listed.get(own),
    others: others.filter(({ issuer }) => issuer !== own),
  });
}
