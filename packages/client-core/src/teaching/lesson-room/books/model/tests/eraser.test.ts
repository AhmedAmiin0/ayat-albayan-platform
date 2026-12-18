import { describe, expect, it } from 'vitest';
import { aBookState, MARK_ID, OTHER_MARK_ID } from '../../testing/book-state.builder';
import { eraseTarget } from '../nearest-mark';

const box = { w: 1000, h: 1000 };
const state = aBookState()
  .opened(2)
  .marked({ id: MARK_ID, p: 2, x: 0.3, y: 0.25 })
  .banded({ id: OTHER_MARK_ID, p: 2, x: 0.2, y: 0.2, w: 0.5, h: 0.04 })
  .build();

describe('eraser: the band under the finger before the nearest ring', () => {
  it('picks the band under the point though a ring is nearer', () => {
    expect(eraseTarget(state, { at: { x: 0.3, y: 0.235 }, box })).toEqual({
      t: 'unhl',
      id: OTHER_MARK_ID,
    });
  });

  it('falls back to the nearest ring off every band', () => {
    const at = { x: 0.3, y: 0.255 };
    expect(eraseTarget(state, { at, box })).toEqual({ t: 'unmark', id: MARK_ID });
  });

  it('finds nothing far from both, or on another page', () => {
    expect(eraseTarget(state, { at: { x: 0.9, y: 0.9 }, box })).toBeNull();
    const turned = aBookState(state).opened(3).build();
    expect(eraseTarget(turned, { at: { x: 0.3, y: 0.21 }, box })).toBeNull();
  });
});
