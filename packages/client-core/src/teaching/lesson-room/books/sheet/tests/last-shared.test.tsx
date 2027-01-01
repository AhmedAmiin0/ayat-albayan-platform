// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aClassroom } from '../../../mushaf/testing/mushaf-classroom';
import type { BookSender } from '../../model';
import { aBookClassroom } from '../../testing/book-classroom';
import { ADMIN, BOOK_ID, STUDENT, TEACHER, VERSION } from '../../testing/book-state.builder';
import { sheetActions, useLastSharedWins } from '..';

const book = { id: BOOK_ID, version: VERSION };

function twoTopics() {
  const [shelf, pages] = [aBookClassroom(), aClassroom()];
  /** A phone from before this rule: its mushaf button leaves an open book as it is. */
  const older = (who: BookSender) => ({ books: shelf.join(who), mushaf: pages.join(who) });
  const updated = (who: BookSender) => {
    const { books, mushaf } = older(who);
    renderHook(() => useLastSharedWins(books, mushaf));
    return { books, mushaf, sheet: sheetActions({ books, mushaf, hide: () => undefined }) };
  };
  const bookSent = () => shelf.memory.sent().map((s) => `${s.from} ${s.msg?.t ?? ''}`);
  return { older, updated, bookSent, rejoin: pages.rejoin };
}

const stage = ({ books, mushaf }: ReturnType<ReturnType<typeof twoTopics>['older']>) => [
  books.state.getState().book?.id ?? null,
  mushaf.state.getState().open,
];

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('the last thing shared takes the stage (docs/82 §4)', () => {
  it('an older phone shares the mushaf over a book: the book closes for everyone', () => {
    const room = twoTopics();
    const teacher = room.updated(TEACHER);
    const phone = room.older(ADMIN);
    const student = room.updated(STUDENT);
    vi.runAllTimers();
    teacher.sheet.showBook(book);
    phone.mushaf.open(5);
    expect([teacher, phone, student].map(stage)).toEqual(Array(3).fill([null, true]));
    expect(room.bookSent().filter((s) => s.endsWith(' close'))).toEqual([
      `${TEACHER.identity} close`,
    ]);
  });

  it('two updated leaders change what is shown without answering each other', () => {
    const room = twoTopics();
    const [teacher, admin] = [room.updated(TEACHER), room.updated(ADMIN)];
    vi.runAllTimers();
    const before = room.bookSent().length;
    teacher.sheet.showBook(book);
    admin.sheet.showQuran();
    teacher.sheet.showBook(book);
    expect([teacher, admin].map(stage)).toEqual(Array(2).fill([BOOK_ID, false]));
    expect(room.bookSent().slice(before)).toEqual([
      `${TEACHER.identity} open`,
      `${ADMIN.identity} close`,
      `${TEACHER.identity} open`,
    ]);
  });

  it('a repeated sync of the mushaf, or its close, leaves the book', () => {
    const room = twoTopics();
    const teacher = room.updated(TEACHER);
    const phone = room.older(ADMIN);
    phone.mushaf.open(5);
    teacher.books.open(book);
    room.rejoin(phone.mushaf);
    room.rejoin(teacher.mushaf);
    vi.runAllTimers();
    phone.mushaf.close();
    expect(teacher.books.state.getState().book?.id).toBe(BOOK_ID);
  });

  it('a student who sends an open changes nothing', () => {
    const teacher = twoTopics().updated(TEACHER);
    teacher.books.open(book);
    teacher.mushaf.receive({ t: 'open', on: true, p: 1 }, STUDENT);
    expect(teacher.books.state.getState().book?.id).toBe(BOOK_ID);
  });
});
