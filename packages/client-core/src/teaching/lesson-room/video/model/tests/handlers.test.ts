import type { VideoMessage } from '@ab/shared/video';
import { describe, expect, it } from 'vitest';
import { initialVideoState, ownerLeft, reduceVideo, type VideoSender, type VideoState } from '..';

const YT = { k: 'yt' as const, id: 'dQw4w9WgXcQ' };
const teacher: VideoSender = { identity: 't', role: 'teacher' };
const guest: VideoSender = { identity: 'g', role: 'guest' };
interface At {
  from?: VideoSender;
  now?: number;
}
const step = (state: VideoState, msg: VideoMessage, at: At = {}) =>
  reduceVideo(state, { msg, from: at.from ?? teacher, now: at.now ?? 0 });

const opened = step(initialVideoState(), { t: 'open', s: YT, pos: 12 }, { now: 1000 });

describe('video handlers', () => {
  it('open plays from the given second for everyone, led by the opener', () => {
    expect(opened).toMatchObject({
      source: YT,
      on: true,
      pos: 12,
      at: 1000,
      owner: 't',
      ownerLeads: true,
    });
  });

  it('pause holds the position; play resumes; a repeat changes nothing', () => {
    const paused = step(opened, { t: 'pause', pos: 20 }, { now: 9000 });
    expect(paused).toMatchObject({ on: false, pos: 20, at: 9000 });
    expect(step(paused, { t: 'pause', pos: 20.5 }, { now: 9500 })).toBe(paused);
    expect(step(paused, { t: 'play', pos: 20 }, { now: 9600 })).toMatchObject({
      on: true,
      pos: 20,
    });
  });

  it('seek moves only when it is more than 2 s from where the room is', () => {
    expect(step(opened, { t: 'seek', pos: 13 }, { now: 1500 })).toBe(opened);
    expect(step(opened, { t: 'seek', pos: 90 }, { now: 1500 })).toMatchObject({
      pos: 90,
      on: true,
    });
  });

  it('a tick within 2 s keeps the state; a drifted one re-anchors it', () => {
    expect(step(opened, { t: 'tick', pos: 22, on: true }, { now: 11_000 })).toBe(opened);
    const drifted = step(opened, { t: 'tick', pos: 30, on: true }, { now: 11_000 });
    expect(drifted).toMatchObject({ pos: 30, at: 11_000 });
  });

  it('stop clears the stage and keeps the permission', () => {
    const allowed = step(opened, { t: 'perm', student: true });
    expect(step(allowed, { t: 'stop' })).toEqual(initialVideoState(true));
    const empty = initialVideoState();
    expect(step(empty, { t: 'stop' })).toBe(empty);
  });

  it('permission off stops a student’s video at once but not a leader’s', () => {
    const allowed = step(initialVideoState(), { t: 'perm', student: true });
    const theirs = step(allowed, { t: 'open', s: YT, pos: 0 }, { from: guest });
    expect(theirs.owner).toBe('g');
    expect(step(theirs, { t: 'perm', student: false })).toEqual(initialVideoState(false));
    const ours = step(opened, { t: 'perm', student: true });
    expect(step(ours, { t: 'perm', student: false })).toMatchObject({
      source: YT,
      studentPerm: false,
    });
    expect(step(ours, { t: 'perm', student: true })).toBe(ours);
  });

  it('a sync gives a late joiner the video at the room’s second, or an empty stage', () => {
    const msg: VideoMessage = { t: 'sync', s: YT, pos: 75, on: true, st: true };
    const late = step(initialVideoState(), msg, { now: 4000 });
    expect(late).toMatchObject({
      source: YT,
      pos: 75,
      at: 4000,
      on: true,
      studentPerm: true,
      owner: 't',
    });
    const none: VideoMessage = { t: 'sync', s: null, pos: 0, on: false, st: true };
    expect(step(opened, none)).toEqual(initialVideoState(true));
  });

  it('the opener leaving hands the video to the leaders', () => {
    expect(ownerLeft(opened, 'x')).toBe(opened);
    expect(ownerLeft(opened, 't')).toMatchObject({ owner: null, ownerLeads: true, source: YT });
  });
});
