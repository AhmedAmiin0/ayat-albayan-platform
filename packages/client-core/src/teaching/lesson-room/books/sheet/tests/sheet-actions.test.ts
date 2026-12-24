import { describe, expect, it, vi } from 'vitest';
import { createBookStore } from '../../store';
import { BOOK_ID, TEACHER, VERSION } from '../../testing/book-state.builder';
import { sheetActions } from '../sheet-actions';

function setup() {
  const books = createBookStore(TEACHER);
  const mushaf = { open: vi.fn(), close: vi.fn() };
  const hide = vi.fn();
  return { books, mushaf, hide, act: sheetActions({ books, mushaf, hide }) };
}

describe('the books sheet choices: one thing on the stage at a time', () => {
  it('a book closes the mushaf page, opens the book and closes the sheet', () => {
    const s = setup();
    s.act.showBook({ id: BOOK_ID, version: VERSION });
    expect(s.mushaf.close).toHaveBeenCalled();
    expect(s.books.state.getState().book?.id).toBe(BOOK_ID);
    expect(s.hide).toHaveBeenCalledTimes(1);
  });

  it('the Quran closes the book; stop closes both', () => {
    const s = setup();
    s.act.showBook({ id: BOOK_ID, version: VERSION });
    s.act.showQuran();
    expect(s.books.state.getState().book).toBeNull();
    expect(s.mushaf.open).toHaveBeenCalledTimes(1);
    s.act.stop();
    expect(s.mushaf.close).toHaveBeenCalledTimes(2);
    expect(s.hide).toHaveBeenCalledTimes(3);
  });

  it('picking the shown book again keeps its page and only closes the sheet', () => {
    const s = setup();
    s.act.showBook({ id: BOOK_ID, version: VERSION });
    s.books.goto(4);
    s.act.showBook({ id: BOOK_ID, version: VERSION });
    expect(s.books.state.getState().page).toBe(4);
    expect(s.hide).toHaveBeenCalledTimes(2);
  });
});

describe('the sheet opens a typed book as typed (docs/74 Phase 2)', () => {
  it('a row of kind text opens a typed book; a PDF row opens as before', () => {
    const { books, act } = setup();
    act.showBook({ id: BOOK_ID, version: VERSION, kind: 'text' });
    expect(books.state.getState().book).toEqual({ id: BOOK_ID, version: VERSION, typed: true });
    act.stop();
    act.showBook({ id: BOOK_ID, version: VERSION, kind: 'pdf' });
    expect(books.state.getState().book).toEqual({ id: BOOK_ID, version: VERSION });
  });
});
