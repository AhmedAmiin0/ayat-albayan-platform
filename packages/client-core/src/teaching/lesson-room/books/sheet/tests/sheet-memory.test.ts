import { describe, expect, it, vi } from 'vitest';
import { createBookStore } from '../../store';
import { BOOK_ID, OTHER_BOOK_ID, TEACHER, VERSION } from '../../testing/book-state.builder';
import { sheetActions } from '../sheet-actions';

const row = { id: BOOK_ID, version: VERSION };

function setup() {
  const books = createBookStore(TEACHER);
  const act = sheetActions({ books, mushaf: { open: vi.fn(), close: vi.fn() }, hide: vi.fn() });
  act.showBook(row);
  books.goto(14);
  return { act, now: () => books.state.getState() };
}

describe('the sheet and the last book (docs/82 §4)', () => {
  it('picking the remembered book opens it on its page', () => {
    const { act, now } = setup();
    act.stop();
    act.showBook(row);
    expect(now().page).toBe(14);
  });

  it('another book, or a new version of the same one, opens on page 1', () => {
    const { act, now } = setup();
    act.stop();
    act.showBook({ id: OTHER_BOOK_ID, version: VERSION });
    expect(now().page).toBe(1);
    act.stop();
    act.showBook({ id: OTHER_BOOK_ID, version: 'b'.repeat(64) });
    expect(now().page).toBe(1);
  });

  it('the kind comes from the picked row, never from memory', () => {
    const { act, now } = setup();
    act.stop();
    act.showBook({ ...row, kind: 'text' });
    expect(now()).toMatchObject({ page: 14, book: { ...row, typed: true } });
  });

  it('choosing the Quran forgets the book; stopping keeps it', () => {
    const { act, now } = setup();
    act.stop();
    expect(now().last?.page).toBe(14);
    act.showBook(row);
    act.showQuran();
    expect(now().last).toBeNull();
  });
});
