import { createHash } from 'node:crypto';
import type { MushafPage } from '@ab/shared/mushaf';

const SET_HASH_LENGTH = 10;

/** Every key a page holds, in output order at every depth (page: v p b c; block: t s a w text). */
const KEY_ORDER = ['v', 'p', 'b', 't', 's', 'a', 'w', 'text', 'c'];

export const pageJson = (page: MushafPage): string => JSON.stringify(page, KEY_ORDER);

/** The set name in every file path: page bytes in page order, then the font files. */
export function setHash(pages: readonly Uint8Array[], fonts: readonly Uint8Array[]): string {
  const hash = createHash('sha256');
  for (const bytes of [...pages, ...fonts]) hash.update(bytes);
  return hash.digest('hex').slice(0, SET_HASH_LENGTH);
}
