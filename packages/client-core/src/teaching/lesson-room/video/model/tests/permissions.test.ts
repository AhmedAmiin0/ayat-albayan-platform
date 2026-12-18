import type { JoinRole } from '@ab/schedule';
import type { VideoMessage } from '@ab/shared/video';
import { describe, expect, it } from 'vitest';
import { isFamilySide } from '@ab/schedule';
import { initialVideoState, mayApplyVideo, reduceVideo, type VideoState } from '..';

const YT = { k: 'yt' as const, id: 'dQw4w9WgXcQ' };
const ROLES: JoinRole[] = ['teacher', 'admin', 'guest', 'guardian', 'sales', 'assistant'];
const LIVE: VideoMessage[] = [
  { t: 'play', pos: 1 },
  { t: 'pause', pos: 1 },
  { t: 'seek', pos: 30 },
  { t: 'stop' },
];

const who = (role: JoinRole | null, identity = `${role ?? 'none'}-1`) => ({ identity, role });
const playing = (owner: string, perm: boolean): VideoState => ({
  ...initialVideoState(perm),
  source: YT,
  on: true,
  owner,
  ownerLeads: owner.startsWith('teacher'),
});

describe('video rules by token role', () => {
  it('counts the guest link and the guardian login as the family side', () => {
    expect(ROLES.filter(isFamilySide)).toEqual(['guest', 'guardian']);
    expect(isFamilySide(null)).toBe(false);
  });

  it.each(ROLES)('%s opens a video on an empty stage only as a leader or while allowed', (role) => {
    const open: VideoMessage = { t: 'open', s: YT, pos: 0 };
    const leader = role === 'teacher' || role === 'admin';
    const family = role === 'guest' || role === 'guardian';
    expect(mayApplyVideo({ msg: open, from: who(role) }, initialVideoState(false))).toBe(leader);
    expect(mayApplyVideo({ msg: open, from: who(role) }, initialVideoState(true))).toBe(
      leader || family,
    );
  });

  it.each(LIVE)('$t: leaders control any video; sales and assistants never', (msg) => {
    const state = playing('guest-1', true);
    expect(mayApplyVideo({ msg, from: who('teacher') }, state)).toBe(true);
    expect(mayApplyVideo({ msg, from: who('admin') }, state)).toBe(true);
    expect(mayApplyVideo({ msg, from: who('sales') }, state)).toBe(false);
    expect(mayApplyVideo({ msg, from: who('assistant') }, state)).toBe(false);
  });

  it.each(LIVE)(
    '$t: a family seat controls only its own video and only with the permission',
    (msg) => {
      const guardian = who('guardian', 'g-1');
      expect(mayApplyVideo({ msg, from: guardian }, playing('g-1', true))).toBe(true);
      expect(mayApplyVideo({ msg, from: guardian }, playing('g-1', false))).toBe(false);
      expect(mayApplyVideo({ msg, from: guardian }, playing('teacher-1', true))).toBe(false);
    },
  );

  it('a student cannot replace the teacher’s video, nor change the permission', () => {
    const open: VideoMessage = { t: 'open', s: YT, pos: 0 };
    expect(mayApplyVideo({ msg: open, from: who('guest') }, playing('teacher-1', true))).toBe(
      false,
    );
    const perm: VideoMessage = { t: 'perm', student: true };
    expect(mayApplyVideo({ msg: perm, from: who('guest') }, initialVideoState())).toBe(false);
    expect(mayApplyVideo({ msg: perm, from: who('admin') }, initialVideoState())).toBe(true);
  });

  it('only the opener ticks', () => {
    const tick: VideoMessage = { t: 'tick', pos: 40, on: true };
    expect(mayApplyVideo({ msg: tick, from: who('teacher') }, playing('teacher-1', false))).toBe(
      true,
    );
    expect(mayApplyVideo({ msg: tick, from: who('admin') }, playing('teacher-1', false))).toBe(
      false,
    );
    expect(mayApplyVideo({ msg: tick, from: who('guest') }, playing('guest-1', false))).toBe(false);
    const left = { ...playing('guest-1', true), owner: null };
    expect(mayApplyVideo({ msg: tick, from: who('admin') }, left)).toBe(true);
    expect(mayApplyVideo({ msg: tick, from: who('guest') }, left)).toBe(false);
  });

  it('a family seat’s sync counts only as the answer this viewer asked for', () => {
    const sync = (st: boolean): VideoMessage => ({ t: 'sync', s: YT, pos: 3, on: true, st });
    const asked = { ...initialVideoState(), awaiting: true };
    const guest = who('guest');
    expect(mayApplyVideo({ msg: sync(true), from: guest }, initialVideoState())).toBe(false);
    expect(mayApplyVideo({ msg: sync(true), from: guest }, asked)).toBe(true);
    expect(mayApplyVideo({ msg: sync(false), from: who('guardian') }, asked)).toBe(true);
    expect(mayApplyVideo({ msg: sync(true), from: who('sales') }, asked)).toBe(false);
    expect(mayApplyVideo({ msg: sync(true), from: who('admin') }, initialVideoState())).toBe(true);
  });

  it('anyone may ask; a refused message returns the very same state', () => {
    const state = playing('teacher-1', false);
    const ask: VideoMessage = { t: 'sync-request' };
    expect(mayApplyVideo({ msg: ask, from: who('guardian') }, state)).toBe(true);
    const msg: VideoMessage = { t: 'stop' };
    expect(reduceVideo(state, { msg, from: who('guest'), now: 0 })).toBe(state);
  });
});
