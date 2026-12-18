import { describe, expect, it } from 'vitest';
import { CURSOR_START, keyStep, movedCursor } from './book-page.helpers';

const press = (key: string, shiftKey = false) => ({ key, shiftKey });

describe('the keyboard cursor on a book page', () => {
  it('moves a short step by arrow and a long one with Shift', () => {
    expect(movedCursor(CURSOR_START, press('ArrowLeft'))?.x).toBeCloseTo(0.45);
    expect(movedCursor(CURSOR_START, press('ArrowUp', true))?.y).toBeCloseTo(0.3);
  });

  it('stops at the edges of the page', () => {
    expect(movedCursor({ x: 0.99, y: 0.01 }, press('ArrowRight', true))).toEqual({ x: 1, y: 0.01 });
    expect(movedCursor({ x: 0.5, y: 0.1 }, press('ArrowUp', true))).toEqual({ x: 0.5, y: 0 });
  });

  it('Enter and Space place at the cursor; other keys do nothing', () => {
    expect(keyStep(CURSOR_START, press('Enter'))).toEqual({ cursor: CURSOR_START, place: true });
    expect(keyStep(CURSOR_START, press(' '))).toEqual({ cursor: CURSOR_START, place: true });
    expect(keyStep(CURSOR_START, press('ArrowDown'))?.place).toBe(false);
    expect(keyStep(CURSOR_START, press('Tab'))).toBeNull();
    expect(movedCursor(CURSOR_START, press('a'))).toBeNull();
  });
});
