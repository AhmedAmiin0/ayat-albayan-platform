import { BOOK_TITLE_MAX } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../../../core/http';
import { parsedCall } from '../../../../../core/http/testing/answering-call';
import { aLessonBook, aPdf } from '../../testing/lesson-book.builder';
import { bookTitleOf, failureOf, refusalOf, uploadOwnBook } from '..';

describe("a teacher's own PDF upload (docs/74)", () => {
  it('names the book after the file, without its extension', () => {
    expect(bookTitleOf('نور البيان.pdf')).toBe('نور البيان');
    expect(bookTitleOf('  Worksheet 3.PDF ')).toBe('Worksheet 3');
    expect(bookTitleOf('.pdf')).toBe('PDF');
    expect(bookTitleOf(`${'ب'.repeat(200)}.pdf`)).toHaveLength(BOOK_TITLE_MAX);
  });

  it('refuses a file over the size setting, or one that is not a PDF, before sending', () => {
    const pdf = (size: number) => ({ name: 'a.pdf', type: 'application/pdf', size });
    expect(refusalOf(pdf(10 * 1024 * 1024), 10)).toBeNull();
    expect(refusalOf(pdf(10 * 1024 * 1024 + 1), 10)).toBe('too_large');
    expect(refusalOf({ name: 'a.png', type: 'image/png', size: 10 }, 10)).toBe('not_pdf');
    expect(refusalOf(pdf(0), 10)).toBe('not_pdf');
  });

  it('takes a .pdf the system gave no type by its name, and nothing else untyped', () => {
    expect(refusalOf({ name: 'Book.PDF ', type: '', size: 10 }, 10)).toBeNull();
    expect(refusalOf({ name: 'book.docx', type: '', size: 10 }, 10)).toBe('not_pdf');
  });

  it('asks for a slot with the hash, uploads the PDF, then reports it uploaded', async () => {
    const api = parsedCall();
    const book = aLessonBook();
    api.onWrite((req) =>
      req.path.endsWith('/uploaded')
        ? book
        : {
            book,
            upload: {
              bucket: 'lesson-books',
              path: 'p',
              token: 't',
              signed_url: 'https://x.test/p',
            },
          },
    );
    const upload = vi.fn(async () => ({ error: null }));
    const pdf = aPdf();
    expect(await uploadOwnBook({ call: api.call, upload }, pdf)).toEqual(book);
    const [start, done] = api.writes();
    expect(start).toMatchObject({
      path: '/books/own/upload-url',
      body: { title: 'نور البيان', size: pdf.size },
    });
    expect(done).toMatchObject({ path: `/books/${book.id}/uploaded` });
    expect(upload).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'p' }),
      expect.objectContaining({ contentType: 'application/pdf' }),
    );
  });

  it('stops when the storage refuses the file', async () => {
    const api = parsedCall();
    api.onWrite(() => ({
      book: aLessonBook(),
      upload: { bucket: 'b', path: 'p', token: 't', signed_url: 'https://x.test/p' },
    }));
    const upload = vi.fn(async () => ({ error: new Error('403') }));
    await expect(uploadOwnBook({ call: api.call, upload }, aPdf())).rejects.toThrow('403');
    expect(api.writes()).toHaveLength(1);
  });

  it('tells a file that is not a PDF and one too large from any other failure', () => {
    const coded = (code: string) => new ApiError(400, { code });
    expect(failureOf(coded('book_not_pdf'))).toBe('not_pdf');
    expect(failureOf(coded('book_too_large'))).toBe('too_large');
    expect(failureOf(coded('not_a_teacher'))).toBe('not_teacher');
    expect(failureOf(new Error('network'))).toBe('failed');
  });
});
