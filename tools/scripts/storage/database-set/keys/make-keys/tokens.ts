import { createHmac, sign, type KeyObject } from 'node:crypto';
import type { TokenRole } from './make-keys.schemas.ts';

const FIVE_YEARS = 5 * 365 * 86_400;

const encoded = (value: unknown): string =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

function bodyOf(role: TokenRole, head: object): string {
  const iat = Math.floor(Date.now() / 1000);
  const claims = { role, iss: 'supabase', iat, exp: iat + FIVE_YEARS };
  return `${encoded({ ...head, typ: 'JWT' })}.${encoded(claims)}`;
}

/** A key of the old kind: whoever checks it holds the secret that made it. */
export function sharedToken(role: TokenRole, secret: string): string {
  const body = bodyOf(role, { alg: 'HS256' });
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
}

/** The same rights, signed with the private half of the pair `kid`. */
export function pairToken(role: TokenRole, kid: string, key: KeyObject): string {
  const body = bodyOf(role, { alg: 'ES256', kid });
  const signature = sign('sha256', Buffer.from(body), { key, dsaEncoding: 'ieee-p1363' });
  return `${body}.${signature.toString('base64url')}`;
}
