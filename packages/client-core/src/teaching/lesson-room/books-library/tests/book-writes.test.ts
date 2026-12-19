import { aLibraryBook } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { bookLibraryKeys, bookLibraryWrites, type BookWritePorts } from '..';

const BOOK = aLibraryBook().build();
const signed = { bucket: 'lesson-books', path: 'p', token: 't', signed_url: 'u' };

const ports = () =>
  ({
    call: vi.fn().mockResolvedValue(BOOK),
    invalidate: vi.fn().mockResolvedValue(undefined),
    upload: vi.fn().mockResolvedValue({ error: null }),
    sha256: vi.fn().mockResolvedValue('a'.repeat(64)),
  }) satisfies BookWritePorts;

describe('bookLibraryWrites', () => {
  it('every write reads the library again', async () => {
    const p = ports();
    const w = bookLibraryWrites(p);
    await w.patch.onSuccess(BOOK);
    await w.assign.onSuccess(BOOK);
    await w.retry.onSuccess(BOOK);
    await w.upload.onSuccess(BOOK);
    expect(p.invalidate).toHaveBeenCalledTimes(4);
    expect(p.invalidate).toHaveBeenCalledWith(bookLibraryKeys.all);
  });

  it('renames, switches, assigns and retries through the library routes', async () => {
    const p = ports();
    const w = bookLibraryWrites(p);
    await w.patch.mutationFn({ id: BOOK.id, body: { title: 'جديد' } });
    await w.assign.mutationFn({ id: BOOK.id, body: { audience: 'all_teachers', teacher_ids: [] } });
    await w.retry.mutationFn(BOOK.id);
    const paths = p.call.mock.calls.map(([req]) => (req as { route: { path: string } }).route.path);
    expect(paths).toEqual(['/books/:id', '/books/:id/teachers', '/books/:id/retry']);
  });

  it('uploads with the ports it was given', async () => {
    const p = ports();
    p.call.mockResolvedValueOnce({ book: BOOK, upload: signed });
    const bytes = new ArrayBuffer(4);
    const file = {
      name: 'a.pdf',
      mime: 'application/pdf',
      size: 4,
      read: () => Promise.resolve(bytes),
    };
    await bookLibraryWrites(p).upload.mutationFn({ title: 'a', file, maxMb: 60 });
    expect(p.sha256).toHaveBeenCalledWith(bytes);
    expect(p.upload).toHaveBeenCalledWith(signed, { body: bytes, contentType: 'application/pdf' });
  });
});
