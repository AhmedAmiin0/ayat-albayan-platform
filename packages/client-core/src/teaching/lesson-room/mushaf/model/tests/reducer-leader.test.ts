import { describe, expect, it } from 'vitest';
import { aMushafState, ADMIN, TEACHER } from '../../testing/mushaf-state.builder';
import { reduce } from '../mushaf-reducer';

const from = TEACHER;

describe('mushaf reducer: what a leader sends', () => {
  it('opens on a page and closes, dropping pointers and browsing', () => {
    const opened = reduce(aMushafState().build(), { msg: { t: 'open', on: true, p: 5 }, from });
    expect(opened).toMatchObject({
      open: true,
      page: 5,
      local: { browsing: false, browsePage: 5 },
    });
    const pointed = aMushafState(opened).pointed('s', '1:1:1').browsing(9).build();
    const closed = reduce(pointed, { msg: { t: 'open', on: false, p: 5 }, from });
    expect(closed).toMatchObject({ open: false, pointers: {}, local: { browsing: false } });
  });

  it('marks a word with one kind at a time and unmarks it', () => {
    const s1 = reduce(aMushafState().build(), { msg: { t: 'mark', w: '1:2:1', k: 'note' }, from });
    const s2 = reduce(s1, { msg: { t: 'mark', w: '1:2:1', k: 'mistake' }, from });
    expect(s2.marks).toEqual({ '1:2:1': 'mistake' });
    expect(s2.lastMark).toEqual({ w: '1:2:1', k: 'mistake' });
    const s3 = reduce(s2, { msg: { t: 'unmark', w: '1:2:1' }, from });
    expect(s3.marks).toEqual({});
  });

  it('shades and unshades an ayah', () => {
    const on = reduce(aMushafState().build(), { msg: { t: 'shade', a: '2:5', on: true }, from });
    expect(on.shades).toEqual({ '2:5': true });
    expect(reduce(on, { msg: { t: 'shade', a: '2:5', on: false }, from }).shades).toEqual({});
  });

  it('points as the teacher and clears the pointer', () => {
    const on = reduce(aMushafState().build(), { msg: { t: 'point', w: '1:1:2' }, from: ADMIN });
    expect(on.pointers).toEqual({ [ADMIN.identity]: { w: '1:1:2', lead: true } });
    expect(reduce(on, { msg: { t: 'point', w: null }, from: ADMIN }).pointers).toEqual({});
  });

  it('sets the student permission and follow', () => {
    const perm = reduce(aMushafState().build(), { msg: { t: 'perm', student: true }, from });
    expect(perm.studentPerm).toBe(true);
    const follow = reduce(perm, { msg: { t: 'follow', on: true }, from });
    expect(follow.follow).toBe(true);
  });

  it('turning follow on brings a browsing student back', () => {
    const state = aMushafState().opened(3).browsing(40).build();
    const next = reduce(state, { msg: { t: 'follow', on: true }, from });
    expect(next.local).toEqual({ browsing: false, browsePage: 3 });
  });

  it('a goto moves a browsing student only while follow is on', () => {
    const alone = aMushafState().opened(3).browsing(40).build();
    expect(reduce(alone, { msg: { t: 'goto', p: 4 }, from })).toMatchObject({
      page: 4,
      local: { browsing: true, browsePage: 40 },
    });
    const following = aMushafState(alone).following().build();
    expect(reduce(following, { msg: { t: 'goto', p: 4 }, from }).local).toEqual({
      browsing: false,
      browsePage: 4,
    });
  });

  it('ignores a sync-request (the engine answers it)', () => {
    const state = aMushafState().build();
    expect(reduce(state, { msg: { t: 'sync-request' }, from })).toBe(state);
  });
});
