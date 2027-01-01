import { createHash } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { storedBook, storeBook } from '@/modules/messaging/inbox/files/pdf/book/book-file';

const PDF = Buffer.from('%PDF-1.4 a book stored once');
const V = createHash('sha256').update(PDF).digest('hex');
let dir = '';

/** A body arriving in pieces, as the socket hands it over. */
const body = (bytes: Buffer, piece = 7) =>
  Readable.from(
    Array.from({ length: Math.ceil(bytes.length / piece) }, (_, i) =>
      bytes.subarray(i * piece, (i + 1) * piece),
    ),
  );

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'bookf-'));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

describe('storeBook: the PDF written to disk as it arrives, never held whole', () => {
  it('stores a book whose bytes match its version, and finds it again by version', async () => {
    expect(await storeBook(body(PDF), { version: V, max: 1000, dir })).toBe('stored');
    const path = await storedBook(V, dir);
    expect(path && (await readFile(path))).toEqual(PDF);
  });

  it('refuses bytes that do not match the version and keeps nothing', async () => {
    const other = 'b'.repeat(64);
    expect(await storeBook(body(PDF), { version: other, max: 1000, dir })).toBe('mismatch');
    expect(await readdir(dir)).toEqual([]);
  });

  it('stops reading past the cap and keeps nothing', async () => {
    expect(await storeBook(body(PDF), { version: V, max: 10, dir })).toBe('too_large');
    expect(await readdir(dir)).toEqual([]);
  });

  it('keeps one book: storing the next removes the last', async () => {
    await storeBook(body(PDF), { version: V, max: 1000, dir });
    const next = Buffer.from('%PDF-1.4 the next book');
    const v2 = createHash('sha256').update(next).digest('hex');
    await storeBook(body(next), { version: v2, max: 1000, dir });
    expect(await storedBook(V, dir)).toBeNull();
    expect(await readdir(dir)).toEqual([`${v2}.pdf`]);
  });

  it('a version that is not a sha256 is never a path', async () => {
    expect(await storedBook('../etc/passwd', dir)).toBeNull();
  });
});
