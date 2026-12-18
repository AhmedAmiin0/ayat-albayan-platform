import type { BookMessage } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { createBookStore } from '../../store';
import { BOOK_ID, MARK_ID, TEACHER, VERSION } from '../../testing/book-state.builder';
import { BOOK_TOOLS, createBookPen } from '..';

const box = { w: 1000, h: 1000 };

function teacherPen() {
  const store = createBookStore(TEACHER, () => MARK_ID);
  const sent: BookMessage[] = [];
  store.onSend((m) => sent.push(m));
  store.open({ id: BOOK_ID, version: VERSION }, 2);
  sent.length = 0;
  return { store, sent, pen: createBookPen(store) };
}

describe('book pen: the highlighter (docs/78 Part 1)', () => {
  it('lists the highlighter first, then the ring kinds and the eraser', () => {
    expect(BOOK_TOOLS.slice(0, 5)).toEqual(['highlight', 'mistake', 'tajweed', 'note', 'erase']);
  });

  it('a drag sends one hl in the colour picked, yellow at first', () => {
    const { pen, sent } = teacherPen();
    pen.pick('highlight');
    expect(pen.state.getState().color).toBe('yellow');
    pen.pickColor('pink');
    pen.drag({ x: 800, y: 300 }, { x: 200, y: 305 }, box);
    expect(sent).toEqual([
      { t: 'hl', id: MARK_ID, p: 2, x: 0.2, y: 0.285, w: 0.6, h: 0.03, c: 'pink' },
    ]);
  });

  it('a tap or a drag with another tool draws no band', () => {
    const { pen, sent } = teacherPen();
    pen.pick('highlight');
    pen.tap({ x: 300, y: 300 }, box);
    pen.drag({ x: 300, y: 300 }, { x: 302, y: 300 }, box);
    pen.pick('mistake');
    pen.drag({ x: 100, y: 300 }, { x: 600, y: 300 }, box);
    expect(sent).toEqual([]);
  });
});
