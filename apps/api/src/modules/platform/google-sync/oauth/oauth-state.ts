import { createHash, createHmac, randomBytes } from 'node:crypto';
import { jsonText } from '@ab/core';
import { safeEqual } from '@/common/infra/crypto/safe-equal';
import { statePayloadSchema, type StatePayload } from './oauth-state.schemas';

const stateText = jsonText(statePayloadSchema);

// The OAuth `state` (CSRF): base64url({ u: admin id, n: nonce, e: expiry }) + '.' + HMAC-SHA256.
// The HMAC key is derived from the server's service key (never sent anywhere); the nonce's sha256
// is kept on google_account, single use, so a state works once, for the admin who started it,
// for 10 minutes.

export const STATE_TTL_MS = 10 * 60_000;

const b64 = (buf: Buffer | string): string => Buffer.from(buf).toString('base64url');
export const stateKey = (secret: string): Buffer =>
  createHmac('sha256', secret).update('google-oauth-state:v1').digest();
const sign = (body: string, key: Buffer): string =>
  b64(createHmac('sha256', key).update(body).digest());
export const nonceHash = (nonce: string): string =>
  createHash('sha256').update(nonce).digest('hex');

/** A new state for `userId`, valid until now + 10 minutes. */
export function newState(input: { userId: string; key: Buffer; now: number }): {
  state: string;
  nonce: string;
  expiresAt: Date;
} {
  const nonce = randomBytes(24).toString('base64url');
  const payload: StatePayload = { u: input.userId, n: nonce, e: input.now + STATE_TTL_MS };
  const body = b64(JSON.stringify(payload));
  return { state: `${body}.${sign(body, input.key)}`, nonce, expiresAt: new Date(payload.e) };
}

const isTwoParts = (parts: readonly string[]): boolean =>
  parts.length === 2 && parts.every((p) => p !== '');

/** The body of a state of exactly two non-empty parts whose HMAC matches, or null. */
function signedBody(input: { state: string; key: Buffer }): string | null {
  const parts = input.state.split('.');
  const [body = '', mac = ''] = parts;
  return isTwoParts(parts) && safeEqual(sign(body, input.key), mac) ? body : null;
}

function payloadOf(body: string): StatePayload | null {
  try {
    return stateText.safeParse(Buffer.from(body, 'base64url').toString('utf8')).data ?? null;
  } catch {
    return null;
  }
}

/** The payload of a well-signed, unexpired state, or null. */
export function readState(input: { state: string; key: Buffer; now: number }): StatePayload | null {
  const body = signedBody(input);
  const payload = body === null ? null : payloadOf(body);
  return payload !== null && payload.e > input.now ? payload : null;
}
