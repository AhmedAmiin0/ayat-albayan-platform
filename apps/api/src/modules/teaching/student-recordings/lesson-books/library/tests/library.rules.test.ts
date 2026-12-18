import { describe, expect, it } from 'vitest';
import {
  exceedsMb,
  isPdfHead,
  mayMarkUploaded,
} from '@/modules/teaching/student-recordings/lesson-books/library/library.rules';
import { aBook, OWNER_TEACHER } from '@/modules/teaching/student-recordings/lesson-books/testing';

const bytes = (s: string) => new TextEncoder().encode(s);

describe('isPdfHead: the first bytes, never the name or the type', () => {
  it.each([
    ['%PDF-1.7', true],
    ['%PDF-', true],
    ['%PDF', false],
    [' %PDF-1.4', false],
    ['<html>', false],
    ['', false],
  ])('%j → %s', (head, ok) => {
    expect(isPdfHead(bytes(head))).toBe(ok);
  });
});

describe('exceedsMb', () => {
  it('the limit itself passes, one byte over does not', () => {
    expect([exceedsMb(60 * 1024 * 1024, 60), exceedsMb(60 * 1024 * 1024 + 1, 60)]).toEqual([
      false,
      true,
    ]);
  });
});

describe('mayMarkUploaded: books.manage, or the owner teacher of its own book', () => {
  const own = aBook().ownedBy().build();
  it.each([
    ['books.manage, any book', { manage: true, teacherId: null, book: aBook().build() }, true],
    ['the owner, its own book', { manage: false, teacherId: OWNER_TEACHER, book: own }, true],
    ['another teacher, an own book', { manage: false, teacherId: 'other', book: own }, false],
    ['no teacher row', { manage: false, teacherId: null, book: own }, false],
    [
      'a teacher, a library book',
      { manage: false, teacherId: OWNER_TEACHER, book: aBook().build() },
      false,
    ],
  ])('%s → %s', (_label, check, ok) => {
    expect(mayMarkUploaded(check)).toBe(ok);
  });
});
