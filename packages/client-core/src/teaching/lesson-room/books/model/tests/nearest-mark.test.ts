import { describe, expect, it } from 'vitest';
import {
  aBookState,
  MARK_ID,
  OTHER_BOOK_ID,
  OTHER_MARK_ID,
} from '../../testing/book-state.builder';
import { nearestMark } from '../nearest-mark';

const box = { w: 1000, h: 1000 };

describe('eraser: the nearest ring within 24 px', () => {
  const state = aBookState()
    .opened(2)
    .marked({ id: MARK_ID, p: 2, x: 0.5, y: 0.5 })
    .marked({ id: OTHER_MARK_ID, p: 2, x: 0.52, y: 0.5 })
    .build();

  it('picks the closer of two rings', () => {
    expect(nearestMark(state, { at: { x: 0.515, y: 0.5 }, box })).toBe(OTHER_MARK_ID);
    expect(nearestMark(state, { at: { x: 0.505, y: 0.5 }, box })).toBe(MARK_ID);
  });

  it('finds nothing past 24 px, measured on the screen', () => {
    expect(nearestMark(state, { at: { x: 0.5, y: 0.5235 }, box })).toBe(MARK_ID);
    expect(nearestMark(state, { at: { x: 0.5, y: 0.5245 }, box })).toBeNull();
    expect(nearestMark(state, { at: { x: 0.5, y: 0.53 }, box: { w: 500, h: 500 } })).toBe(MARK_ID);
  });

  it('ignores rings of another page or another book', () => {
    const turned = aBookState(state).opened(3).build();
    expect(nearestMark(turned, { at: { x: 0.5, y: 0.5 }, box })).toBeNull();
    const other = aBookState(state).opened(2, OTHER_BOOK_ID).build();
    expect(nearestMark(other, { at: { x: 0.5, y: 0.5 }, box })).toBeNull();
  });
});
