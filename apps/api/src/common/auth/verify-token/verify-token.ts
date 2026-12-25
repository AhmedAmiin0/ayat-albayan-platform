import {
  createRemoteJWKSet,
  decodeJwt,
  decodeProtectedHeader,
  jwtVerify,
  type JWTPayload,
  type JWTVerifyGetKey,
} from 'jose';
import { accessClaimsSchema } from './verify-token.schemas';
import type { AuthUser, TrustedIssuer, VerifierOptions } from './verify-token.types';

type Check = (token: string) => Promise<{ payload: JWTPayload }>;

const AUDIENCE = 'authenticated';
const ASYMMETRIC = ['ES256', 'RS256'];

export const keyList = (address: string): JWTVerifyGetKey => createRemoteJWKSet(new URL(address));

/** The own issuer: the only one that may also sign with the shared secret. */
function ownCheck(issuer: string, opts: VerifierOptions): Check {
  const jwks = opts.jwks ?? keyList(`${issuer}/.well-known/jwks.json`);
  const secret = opts.jwtSecret ? new TextEncoder().encode(opts.jwtSecret) : undefined;
  const wanted = { issuer, audience: AUDIENCE };
  return async (token) =>
    decodeProtectedHeader(token).alg === 'HS256'
      ? jwtVerify(token, secret ?? failNoSecret(), wanted)
      : jwtVerify(token, jwks, wanted);
}

const otherCheck = ({ issuer, keys }: TrustedIssuer): [string, Check] => [
  issuer,
  (token) => jwtVerify(token, keys, { issuer, audience: AUDIENCE, algorithms: ASYMMETRIC }),
];

/** Builds a Supabase access-token verifier. Throws on invalid/expired tokens. */
export function createTokenVerifier(opts: VerifierOptions) {
  const own = `${opts.supabaseUrl}/auth/v1`;
  // The own issuer last: listed in AUTH_ISSUERS as well, it still keeps its own check.
  const checks = new Map([...(opts.others ?? []).map(otherCheck), [own, ownCheck(own, opts)]]);

  return async (token: string): Promise<AuthUser> => {
    // Unverified, only to pick the entry: its own keys then check signature, issuer and audience.
    const check = checks.get(decodeJwt(token).iss ?? '') ?? failUnknownIssuer();
    const { payload } = await check(token);
    const { sub, email, user_role, session_id } = accessClaimsSchema.parse(payload);
    return { id: sub, email, role: user_role, sessionId: session_id };
  };
}

function failNoSecret(): never {
  throw new Error('HS256 token received but SUPABASE_JWT_SECRET is not set');
}

function failUnknownIssuer(): never {
  throw new Error('token of an unknown issuer');
}
