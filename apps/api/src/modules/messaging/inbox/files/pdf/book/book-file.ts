import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Transform, type Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { StoreBook, StoreResult } from './book.types';

// ayat-pdf keeps the one book being rendered as a file in its /tmp (docs/74 «PDF to pages»): the
// body is written as it arrives and hashed on the way, so node never holds the PDF, and each page
// is rendered from that file instead of a copy sent with every page.

const VERSION = /^[0-9a-f]{64}$/;
const defaultDir = (): string => join(tmpdir(), 'book');
const fileOf = (dir: string, version: string): string => join(dir, `${version}.pdf`);

class TooLarge extends Error {}

/** Counts and hashes the bytes passing through; past `max` the stream fails with TooLarge. */
function meter(max: number) {
  const hash = createHash('sha256');
  let size = 0;
  const pass = new Transform({
    transform(chunk: Buffer, _enc, done) {
      size += chunk.length;
      const over = size > max;
      if (!over) hash.update(chunk);
      done(over ? new TooLarge() : null, over ? undefined : chunk);
    },
  });
  return { pass, digest: () => hash.digest('hex') };
}

/** The body as `<dir>/<version>.pdf`, the last book removed first; kept only if it matches. */
export async function storeBook(body: Readable, input: StoreBook): Promise<StoreResult> {
  const dir = input.dir ?? defaultDir();
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const file = fileOf(dir, input.version);
  const { pass, digest } = meter(input.max);
  const written = await pipeline(body, pass, createWriteStream(file)).then(
    () => (digest() === input.version ? 'stored' : 'mismatch'),
    (e: unknown) => (e instanceof TooLarge ? 'too_large' : 'cut'),
  );
  if (written !== 'stored') await rm(file, { force: true });
  return written;
}

/** The stored book of this version, or null (another book, a restart, not a sha256). */
export async function storedBook(version: string, dir = defaultDir()): Promise<string | null> {
  if (!VERSION.test(version)) return null;
  const file = fileOf(dir, version);
  return (await stat(file).catch(() => null))?.isFile() ? file : null;
}
