import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { PinnedFile } from './source.types.ts';

export const sha256Hex = (bytes: Uint8Array): string =>
  createHash('sha256').update(bytes).digest('hex');

const HASH_LENGTH = 64;
const NAME_AT = HASH_LENGTH + 2;

const sumLine = z
  .string()
  .regex(/^[0-9a-f]{64} {2}\S+$/)
  .transform((line): [string, string] => [line.slice(NAME_AT), line.slice(0, HASH_LENGTH)]);

const isFilled = (line: string): boolean => line.trim() !== '';

/** `sha256sum` output → file name → hash. */
export const parseSums = (text: string): Map<string, string> =>
  new Map(
    text
      .split('\n')
      .filter(isFilled)
      .map((line) => sumLine.parse(line)),
  );

/** Throws unless the bytes hash to the pin, so a changed source never reaches a page file. */
export function assertPinned(sums: ReadonlyMap<string, string>, file: PinnedFile): void {
  const pinned = sums.get(file.name);
  const actual = sha256Hex(file.bytes);
  if (pinned !== actual) {
    throw new Error(`${file.name}: sha256 ${actual} is not the pinned ${pinned ?? '(none)'}`);
  }
}
