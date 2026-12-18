import { aLibraryBook } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../../../core/http';
import { bookFileProblem, bookUploadProblem, uploadBook, type BookUploadDeps } from '..';

const MiB = 1024 * 1024;
const BOOK = aLibraryBook().build();
const signed = {
  bucket: 'lesson-books',
  path: `${BOOK.id}/v/source.pdf`,
  token: 't',
  signed_url: 'u',
};
const bytes = new TextEncoder().encode('%PDF-1.4 test').buffer;
const pdf = {
  name: 'كتاب.pdf',
  mime: 'application/pdf',
  size: 13,
  read: () => Promise.resolve(bytes),
};

const deps = (error: Error | null = null) =>
  ({
    api: {
      uploadUrl: vi.fn().mockResolvedValue({ book: BOOK, upload: signed }),
      uploaded: vi.fn().mockResolvedValue(BOOK),
    },
    upload: vi.fn().mockResolvedValue({ error }),
    sha256: vi.fn().mockResolvedValue('f'.repeat(64)),
  }) satisfies BookUploadDeps;

describe('bookFileProblem', () => {
  it('lets a PDF within the setting through', () => {
    expect(bookFileProblem({ mime: 'application/pdf', size: 15 * MiB }, 15)).toBeNull();
  });

  it('refuses another type, an empty file and one over the setting', () => {
    expect(bookFileProblem({ mime: 'image/png', size: 10 }, 60)).toBe('type');
    expect(bookFileProblem({ mime: 'application/pdf', size: 0 }, 60)).toBe('type');
    expect(bookFileProblem({ mime: 'application/pdf', size: 5 * MiB + 1 }, 5)).toBe('too_large');
  });

  it('never lets the setting pass the ceiling the PDF sandbox holds (15 MB)', () => {
    expect(bookFileProblem({ mime: 'application/pdf', size: 15 * MiB }, 500)).toBeNull();
    expect(bookFileProblem({ mime: 'application/pdf', size: 15 * MiB + 1 }, 500)).toBe('too_large');
  });
});

describe('uploadBook', () => {
  it('hashes, signs, uploads the PDF, then says uploaded', async () => {
    const d = deps();
    const stages: string[] = [];
    const made = await uploadBook(d, {
      title: 'كتاب',
      file: pdf,
      maxMb: 60,
      onStage: (s) => stages.push(s),
    });
    expect(d.sha256).toHaveBeenCalledWith(bytes);
    expect(d.api.uploadUrl).toHaveBeenCalledWith({
      title: 'كتاب',
      version: 'f'.repeat(64),
      size: 13,
    });
    expect(d.upload).toHaveBeenCalledWith(signed, { body: bytes, contentType: 'application/pdf' });
    expect(d.api.uploaded).toHaveBeenCalledWith(BOOK.id);
    expect(made).toBe(BOOK);
    expect(stages).toEqual(['hashing', 'uploading', 'processing']);
  });

  it.each([
    ['a non-PDF', { ...pdf, mime: 'image/jpeg' }, 'type'],
    ['an oversize file', { ...pdf, size: 61 * MiB }, 'too_large'],
  ])('refuses %s before any request', async (_label, file, problem) => {
    const d = deps();
    const read = vi.fn();
    await expect(
      uploadBook(d, { title: 'x', file: { ...file, read }, maxMb: 60 }),
    ).rejects.toMatchObject({
      problem,
    });
    expect(read).not.toHaveBeenCalled();
    expect(d.api.uploadUrl).not.toHaveBeenCalled();
    expect(d.upload).not.toHaveBeenCalled();
  });

  it('never says uploaded when the storage refused the file', async () => {
    const d = deps(new Error('refused'));
    await expect(uploadBook(d, { title: 'x', file: pdf, maxMb: 60 })).rejects.toMatchObject({
      problem: 'failed',
    });
    expect(d.api.uploaded).not.toHaveBeenCalled();
  });
});

describe('bookUploadProblem', () => {
  it('reads the API refusals and anything else as failed', () => {
    expect(bookUploadProblem(new ApiError(400, { code: 'book_not_pdf' }))).toBe('type');
    expect(bookUploadProblem(new ApiError(413, { code: 'book_too_large' }))).toBe('too_large');
    const invalid = { code: 'validation_failed', issues: [{ message: 'book_too_large' }] };
    expect(bookUploadProblem(new ApiError(400, invalid))).toBe('too_large');
    expect(bookUploadProblem(new Error('offline'))).toBe('failed');
  });
});
