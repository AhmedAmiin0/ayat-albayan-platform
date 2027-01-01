import type { MushafMessageOf } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import { aMushafState, TEACHER } from '../../testing/mushaf-state.builder';
import { reduce } from '../mushaf-reducer';
import { mergeSync, syncMessages } from '../mushaf-sync';

const from = TEACHER;
type Sync = MushafMessageOf<'sync'>;
const sync = (patch: Partial<Sync>): Sync => ({
  t: 'sync',
  first: true,
  on: true,
  p: 7,
  f: true,
  st: false,
  m: [],
  sh: [],
  ...patch,
});

describe('mushaf model edges', () => {
  it('unmarking one word keeps the others', () => {
    const state = aMushafState().marked('1:1:1', 'note').marked('1:1:2', 'mistake').build();
    expect(reduce(state, { msg: { t: 'unmark', w: '1:1:1' }, from }).marks).toEqual({
      '1:1:2': 'mistake',
    });
  });

  it('opening again on another page moves to it', () => {
    const state = aMushafState().opened(2).build();
    expect(reduce(state, { msg: { t: 'open', on: true, p: 3 }, from }).page).toBe(3);
  });

  it('a goto to the same page pulls back only a browsing student under follow', () => {
    const following = aMushafState().opened(3).following();
    const browsing = following.browsing(9).build();
    expect(reduce(browsing, { msg: { t: 'goto', p: 3 }, from }).local.browsing).toBe(false);
    const still = following.build();
    expect(reduce(still, { msg: { t: 'goto', p: 3 }, from })).toBe(still);
    const alone = aMushafState().opened(3).browsing(9).build();
    expect(reduce(alone, { msg: { t: 'goto', p: 3 }, from })).toBe(alone);
  });

  it('a first chunk with fewer marks drops the missing ones', () => {
    const state = mergeSync(
      aMushafState().build(),
      sync({
        m: [
          ['1:1:1', 'note'],
          ['1:1:2', 'note'],
        ],
      }),
    );
    expect(mergeSync(state, sync({ m: [['1:1:1', 'note']] })).marks).toEqual({ '1:1:1': 'note' });
  });

  it('a following sync moves a browsing viewer back only when the shared page changes', () => {
    const state = mergeSync(aMushafState().build(), sync({}));
    const away = { ...state, local: { browsing: true, browsePage: 3 } };
    expect(mergeSync(away, sync({}))).toBe(away);
    expect(mergeSync(away, sync({ p: 8 })).local).toEqual({ browsing: false, browsePage: 8 });
    const closed = { ...away, open: false };
    expect(mergeSync(closed, sync({})).local).toEqual({ browsing: false, browsePage: 7 });
    const free = { ...away, follow: false };
    expect(mergeSync(free, sync({})).local).toEqual({ browsing: false, browsePage: 7 });
    expect(mergeSync(away, sync({ f: false, p: 8 })).local).toBe(away.local);
  });

  it('a chunk is filled exactly up to the budget', () => {
    const state = aMushafState().opened(7).marked('1:1:1', 'note').marked('1:1:2', 'note').build();
    const empty = { t: 'sync', first: false, on: true, p: 7, f: false, st: false, m: [], sh: [] };
    const items = ['["1:1:1","note"]', '["1:1:2","note"]'].map((s) => s.length + 1);
    const exact = JSON.stringify(empty).length + items.reduce((a, b) => a + b, 0);
    expect(syncMessages(state, exact)).toHaveLength(1);
    expect(syncMessages(state, exact - 1)).toHaveLength(2);
  });
});
