import type { MushafMessage } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import { aMushafState, TEACHER } from '../../testing/mushaf-state.builder';
import { reduce } from '../mushaf-reducer';

const state = aMushafState()
  .opened(3)
  .marked('1:1:1', 'note')
  .shaded('1:2')
  .pointed(TEACHER.identity, '1:1:3', true)
  .studentsAllowed()
  .build();

const NO_CHANGE: MushafMessage[] = [
  { t: 'open', on: true, p: 3 },
  { t: 'goto', p: 3 },
  { t: 'follow', on: false },
  { t: 'perm', student: true },
  { t: 'mark', w: '1:1:1', k: 'note' },
  { t: 'unmark', w: '1:1:2' },
  { t: 'shade', a: '1:2', on: true },
  { t: 'shade', a: '1:3', on: false },
  { t: 'point', w: '1:1:3' },
  { t: 'sync-request' },
];

describe('mushaf reducer: nothing changes', () => {
  it.each(NO_CHANGE)('returns the same state object for %j', (msg) => {
    expect(reduce(state, { msg, from: TEACHER })).toBe(state);
  });

  it('returns the same state for clearing a pointer nobody has', () => {
    const none = aMushafState().build();
    expect(reduce(none, { msg: { t: 'point', w: null }, from: TEACHER })).toBe(none);
  });

  it('keeps untouched parts by reference', () => {
    const next = reduce(state, { msg: { t: 'mark', w: '1:1:2', k: 'mistake' }, from: TEACHER });
    expect(next.shades).toBe(state.shades);
    expect(next.pointers).toBe(state.pointers);
  });
});
