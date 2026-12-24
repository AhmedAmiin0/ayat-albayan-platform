import { describe, expect, it } from 'vitest';
import { createBookStore } from '../../store';
import { BOOK_ID, TEACHER, VERSION } from '../../testing/book-state.builder';
import { createBookPen, typedToolsForBook } from '..';

const typed = { id: BOOK_ID, version: VERSION, typed: true as const };
const at = { n: 12, h: 1 as const, w: 3 };

function teacherPen() {
  let n = 0;
  const store = createBookStore(TEACHER, () => `00000000-0000-4000-8000-00000000000${(n += 1)}`);
  store.open(typed, 2);
  return { store, pen: createBookPen(store) };
}

const words = (store: ReturnType<typeof teacherPen>['store']) =>
  Object.values(store.state.getState().words);

describe('book pen on a typed book (docs/74 Phase 2)', () => {
  it('a typed book has no highlighter and no pointer: its marks are words', () => {
    expect(typedToolsForBook({ canMark: true, leads: true })).toEqual([
      'mistake',
      'tajweed',
      'note',
      'erase',
    ]);
    expect(typedToolsForBook({ canMark: true, leads: false })).toEqual([
      'mistake',
      'tajweed',
      'erase',
    ]);
    expect(typedToolsForBook({ canMark: false, leads: false })).toEqual([]);
  });

  it('a tap on a word marks the whole word with the picked kind', () => {
    const { store, pen } = teacherPen();
    pen.pick('tajweed');
    pen.tapWord(at);
    expect(words(store)).toEqual([expect.objectContaining({ ...at, l: null, k: 'tajweed', p: 2 })]);
  });

  it('with letters on, a tap opens the letter choice and a pick marks that letter', () => {
    const { store, pen } = teacherPen();
    pen.setLetters(true);
    pen.tapWord(at);
    expect(pen.state.getState().letterFor).toEqual(at);
    expect(words(store)).toEqual([]);
    pen.pickLetter(2);
    expect(words(store)).toEqual([expect.objectContaining({ ...at, l: 2, k: 'mistake' })]);
    expect(pen.state.getState().letterFor).toBeNull();
  });

  it('closing the letter choice marks nothing', () => {
    const { store, pen } = teacherPen();
    pen.setLetters(true);
    pen.tapWord(at);
    pen.closeLetter();
    pen.pickLetter(1);
    expect(words(store)).toEqual([]);
  });

  it('a note on a word opens its one-line field', () => {
    const { pen } = teacherPen();
    pen.pick('note');
    pen.tapWord(at);
    expect(pen.state.getState().noteFor).not.toBeNull();
  });

  it('the eraser on a word takes its newest mark away', () => {
    const { store, pen } = teacherPen();
    pen.tapWord(at);
    pen.pick('erase');
    pen.tapWord(at);
    expect(words(store)).toEqual([]);
  });

  it('a tool a typed book does not offer (left from a PDF page) marks a mistake', () => {
    for (const tool of ['point', 'highlight'] as const) {
      const { store, pen } = teacherPen();
      pen.pick(tool);
      pen.tapWord(at);
      expect(words(store)).toEqual([expect.objectContaining({ k: 'mistake' })]);
    }
  });
});
