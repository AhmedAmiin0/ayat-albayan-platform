import { describe, expect, it } from 'vitest';
import { createBookStore } from '../../store';
import { BOOK_ID, MARK_ID, STUDENT, TEACHER, VERSION } from '../../testing/book-state.builder';
import { BOOK_TOOLS, createBookPen, toolsForBook } from '..';

const box = { w: 800, h: 1100 };
const book = { id: BOOK_ID, version: VERSION };

function teacherPen() {
  const store = createBookStore(TEACHER, () => MARK_ID);
  store.open(book, 2);
  return { store, pen: createBookPen(store) };
}

describe('book pen', () => {
  it('gives every tool to whoever may mark, none to anyone else', () => {
    expect(toolsForBook(true)).toEqual(BOOK_TOOLS);
    expect(toolsForBook(false)).toEqual([]);
  });

  it('a tap with a kind puts a ring of that kind on the page on screen', () => {
    const { store, pen } = teacherPen();
    pen.pick('tajweed');
    pen.tap({ x: 400, y: 550 }, box);
    expect(store.state.getState().marks[MARK_ID]).toMatchObject({
      p: 2,
      x: 0.5,
      y: 0.5,
      k: 'tajweed',
    });
    expect(pen.state.getState().noteFor).toBeNull();
  });

  it('a note ring opens its one-line field until closed', () => {
    const { pen } = teacherPen();
    pen.pick('note');
    pen.tap({ x: 80, y: 110 }, box);
    expect(pen.state.getState().noteFor).toBe(MARK_ID);
    pen.closeNote();
    expect(pen.state.getState().noteFor).toBeNull();
  });

  it('the eraser removes the nearest ring within reach', () => {
    const { store, pen } = teacherPen();
    pen.tap({ x: 400, y: 550 }, box);
    pen.pick('erase');
    pen.tap({ x: 420, y: 550 }, box);
    expect(store.state.getState().marks).toEqual({});
  });

  it('points for a student, who starts with the pointer', () => {
    const store = createBookStore(STUDENT);
    store.receive({ t: 'open', b: BOOK_ID, v: VERSION, p: 1 }, TEACHER);
    store.receive({ t: 'perm', student: true }, TEACHER);
    const pen = createBookPen(store);
    expect(pen.state.getState().tool).toBe('point');
    pen.tap({ x: 200, y: 275 }, box);
    expect(store.state.getState().pointers[STUDENT.identity]).toMatchObject({
      p: 1,
      x: 0.25,
      y: 0.25,
    });
  });

  it('a refused note opens no field', () => {
    const store = createBookStore(STUDENT);
    store.receive({ t: 'open', b: BOOK_ID, v: VERSION, p: 1 }, TEACHER);
    const pen = createBookPen(store);
    pen.pick('note');
    pen.tap({ x: 1, y: 1 }, box);
    expect(pen.state.getState().noteFor).toBeNull();
  });
});
