import { createHash, randomBytes } from 'node:crypto';

// The ring's single-use token rides in the call push to a phone with no session (docs/79 §5): 256
// random bits, of which only the sha256 is stored (lesson_rings.decline_token_hash).

export const newRingToken = (): string => randomBytes(32).toString('base64url');

export const hashRingToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
