import type { MushafMessageOf } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import { aMushafState, STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { reduce } from '../mushaf-reducer';
import { mergeSync } from '../mushaf-sync';

type Sync = MushafMessageOf<'sync'>;
const sync = (patch: Partial<Sync>): Sync => ({
  t: 'sync',
  first: true,
  on: true,
  p: 7,
  f: false,
  st: false,
  m: [],
  sh: [],
  ...patch,
});

describe('mushaf sync merge', () => {
  it('a first chunk replaces marks and shades and takes the flags', () => {
    const old = aMushafState().marked('1:1:1', 'note').shaded('1:1').build();
    const next = mergeSync(old, sync({ st: true, m: [['2:3:4', 'tajweed']], sh: ['2:3'] }));
    expect(next).toMatchObject({ open: true, page: 7, studentPerm: true, follow: false });
    expect(next.marks).toEqual({ '2:3:4': 'tajweed' });
    expect(next.shades).toEqual({ '2:3': true });
  });

  it('later chunks add to what came before', () => {
    const first = mergeSync(aMushafState().build(), sync({ m: [['1:1:1', 'note']] }));
    const second = mergeSync(first, sync({ first: false, m: [['1:1:2', 'mistake']], sh: ['1:3'] }));
    expect(second.marks).toEqual({ '1:1:1': 'note', '1:1:2': 'mistake' });
    expect(second.shades).toEqual({ '1:3': true });
  });

  it('a following sync brings a browsing viewer back, a non-following one leaves them', () => {
    const browsing = aMushafState().browsing(30).build();
    expect(mergeSync(browsing, sync({ f: true })).local).toEqual({
      browsing: false,
      browsePage: 7,
    });
    expect(mergeSync(browsing, sync({})).local).toBe(browsing.local);
  });

  it('returns the same state when the chunk changes nothing', () => {
    const state = mergeSync(aMushafState().build(), sync({ f: true, m: [['1:1:1', 'note']] }));
    expect(mergeSync(state, sync({ f: true, m: [['1:1:1', 'note']] }))).toBe(state);
    expect(mergeSync(state, sync({ first: false, f: true }))).toBe(state);
  });

  it('keeps an unchanged record by reference', () => {
    const state = aMushafState().opened(7).marked('1:1:1', 'note').build();
    const next = mergeSync(state, sync({ m: [['1:1:1', 'note']], sh: ['1:2'] }));
    expect(next.marks).toBe(state.marks);
    expect(next.shades).not.toBe(state.shades);
  });

  it.each([
    ['page', { p: 8 }],
    ['open', { on: false }],
    ['permission', { st: true }],
  ])('a changed %s alone makes a new state', (_name, patch) => {
    const state = mergeSync(aMushafState().build(), sync({}));
    expect(mergeSync(state, sync(patch))).not.toBe(state);
  });

  it('only a leader sync is applied', () => {
    const state = aMushafState().build();
    const msg = sync({ m: [['1:1:1', 'mistake']] });
    expect(reduce(state, { msg, from: STUDENT })).toBe(state);
    expect(reduce(state, { msg, from: TEACHER }).marks).toEqual({ '1:1:1': 'mistake' });
  });
});
