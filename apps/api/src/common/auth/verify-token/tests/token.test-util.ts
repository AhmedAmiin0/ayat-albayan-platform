import {
  exportJWK,
  generateKeyPair,
  SignJWT,
  type CryptoKey,
  type JWK,
  type JWTPayload,
} from 'jose';
import { vi } from 'vitest';

export const OWN_URL = 'http://127.0.0.1:54321';
export const OWN = `${OWN_URL}/auth/v1`;
export const OTHER = 'https://other.test/auth/v1';
export const SHARED_SECRET = 'super-secret-jwt-token-with-at-least-32-characters-long';
export const keysOf = (issuer: string): string => `${issuer}/.well-known/jwks.json`;

interface Signer {
  key: CryptoKey | Uint8Array;
  alg: string;
}

interface Pair {
  signer: Signer;
  jwk: JWK;
}

export const sharedSigner: Signer = { key: new TextEncoder().encode(SHARED_SECRET), alg: 'HS256' };

/** Every pair has the same `kid`: only the issuer's own list tells two of them apart. */
export async function es256Pair(): Promise<Pair> {
  const { publicKey, privateKey } = await generateKeyPair('ES256');
  const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'ES256' };
  return { signer: { key: privateKey, alg: 'ES256' }, jwk };
}

/** A token as `claims` say; `iss`, `aud` and `exp` are the caller's to give or to get wrong. */
export const sign = (claims: JWTPayload, { key, alg }: Signer): Promise<string> =>
  new SignJWT({ sub: 'u1', aud: 'authenticated', exp: Date.now() / 1000 + 600, ...claims })
    .setProtectedHeader({ alg, kid: 'k1' })
    .sign(key);

/** Serves each key list at its address; returns every address that was asked, in order. */
export function serveKeys(lists: Record<string, JWK>): string[] {
  const asked: string[] = [];
  vi.stubGlobal('fetch', (input: string | URL) => {
    const address = String(input);
    asked.push(address);
    const jwk = lists[address];
    const body = JSON.stringify({ keys: jwk ? [jwk] : [] });
    return Promise.resolve(new Response(body, { status: jwk ? 200 : 404 }));
  });
  return asked;
}
