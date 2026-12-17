import type { Sha256 } from './sha256.port';

const hexByte = (byte: number): string => byte.toString(16).padStart(2, '0');

/** Web Crypto's digest, in every browser and in Node. */
export const subtleSha256: Sha256 = async (bytes) => {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), hexByte).join('');
};
