import { describe, expect, it } from 'vitest';
import {
  bookFiles,
  readyBook,
  toLessonBook,
  toRoomBooks,
} from '@/modules/teaching/student-recordings/lesson-books/store';
import {
  aBook,
  BOOK_ID,
  VERSION,
} from '@/modules/teaching/student-recordings/lesson-books/testing';

const TEACHER = '7e000000-0000-4000-8000-000000000001';

describe('toLessonBook: a row as the admin library reads it', () => {
  it('lists the chosen teachers and never the storage paths', () => {
    const book = toLessonBook(aBook().ready(3).chosen(TEACHER).build());
    expect(book).toMatchObject({ id: BOOK_ID, status: 'ready', page_count: 3 });
    expect(book.teacher_ids).toEqual([TEACHER]);
    expect(Object.keys(book)).not.toContain('source_path');
    expect(Object.keys(book)).not.toContain('files_path');
  });

  it('a status the contract does not know throws (a 500, never a silent row)', () => {
    expect(() => toLessonBook(aBook().with({ status: 'rendering' }).build())).toThrow();
  });
});

describe('readyBook: what the page call needs, or null', () => {
  it('a ready row with its files', () => {
    expect(readyBook(aBook().ready(4).build())).toEqual({
      id: BOOK_ID,
      version: VERSION,
      pageCount: 4,
      filesPath: `${BOOK_ID}/${VERSION}`,
    });
  });

  it('processing, failed or disabled is null', () => {
    expect(readyBook(aBook().build())).toBeNull();
    expect(readyBook(aBook().ready().failed('x').build())).toBeNull();
    expect(readyBook(aBook().ready().disabled().build())).toBeNull();
  });
});

describe('bookFiles: the keys of one version, never changed once written', () => {
  it('names the source, the pages, the thumbnails and the manifest', () => {
    const f = bookFiles(`minio:${BOOK_ID}/${VERSION}`);
    expect([f.page(2), f.thumb(2), f.manifest]).toEqual([
      `minio:${BOOK_ID}/${VERSION}/pages/2.jpg`,
      `minio:${BOOK_ID}/${VERSION}/thumbs/2.jpg`,
      `minio:${BOOK_ID}/${VERSION}/manifest.json`,
    ]);
  });
});

describe('toRoomBooks', () => {
  it("reads lesson_room_books' rows; a row without a version is an error", () => {
    const row = { id: BOOK_ID, title: 'ن', version: VERSION, page_count: 3, created_at: 'x' };
    expect(() => toRoomBooks([row])).toThrow();
    const ok = { ...row, created_at: '2026-12-20T08:00:00+00:00' };
    expect(toRoomBooks([ok])).toEqual({ books: [{ ...ok, kind: 'pdf' }] });
    expect(() => toRoomBooks([{ ...ok, version: null }])).toThrow();
  });
});
