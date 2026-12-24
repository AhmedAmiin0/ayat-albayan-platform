import { createHash } from 'node:crypto';
import { vi } from 'vitest';
import type { BookPageImages } from '@/modules/messaging/inbox/files/pdf/book';
import type { BookSandbox } from '@/modules/teaching/student-recordings/lesson-books/render';

// Test doubles of the render job: an object store in memory and a sandbox that renders pages of
// a known size, without poppler.

const PDF = new TextEncoder().encode('%PDF-1.4 three pages');
export const PDF_SHA = createHash('sha256').update(PDF).digest('hex');
export const BOOK = 'b0000000-0000-4000-8000-000000000001';
export const SOURCE = `${BOOK}/${PDF_SHA}/source.pdf`;

export function fakeStorage(source: Uint8Array | null = PDF) {
  const objects = new Map<string, { body: Uint8Array; contentType: string }>();
  return {
    objects,
    download: vi.fn(async () => source),
    upload: vi.fn(async (o: { path: string; body: Uint8Array; contentType: string }) => {
      objects.set(o.path, { body: o.body, contentType: o.contentType });
      return `minio:${o.path}`;
    }),
    storedPathFor: vi.fn((path: string) => `minio:${path}`),
  };
}

const image = (page: number): BookPageImages => ({
  jpg: new Uint8Array([page]),
  thumb: new Uint8Array([page, 0]),
  w: 1280,
  h: 1800 + page,
});

export function fakeSandbox(pages = 3): BookSandbox & { calls: number[] } {
  const calls: number[] = [];
  return {
    calls,
    ready: vi.fn(async () => true),
    open: vi.fn(async (_pdf: Uint8Array, _version: string) => pages),
    page: vi.fn(async (_version: string, page: number) => {
      calls.push(page);
      return image(page);
    }),
  };
}
