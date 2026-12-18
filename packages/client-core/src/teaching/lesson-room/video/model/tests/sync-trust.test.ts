import type { VideoMessage } from '@ab/shared/video';
import { describe, expect, it } from 'vitest';
import { initialVideoState, reduceVideo, type VideoSender, type VideoState } from '..';

const URL = { k: 'url' as const, u: 'https://cdn.example.com/a.mp4' };
const guest: VideoSender = { identity: 'g', role: 'guest' };
const admin: VideoSender = { identity: 'a', role: 'admin' };
const claim = (s: typeof URL | null): VideoMessage => ({
  t: 'sync',
  s,
  pos: 0,
  on: true,
  st: true,
});
const asking = (): VideoState => ({ ...initialVideoState(false), awaiting: true });

describe('a sync from a family seat', () => {
  it('is dropped unless this viewer asked: a student cannot grant itself the permission', () => {
    const idle = initialVideoState(false);
    for (const s of [null, URL]) {
      const after = reduceVideo(idle, { msg: claim(s), from: guest, now: 0 });
      expect(after).toBe(idle);
    }
  });

  it('answers a viewer that asked, but never raises a leader’s permission', () => {
    const teacher = reduceVideo(asking(), {
      msg: claim(URL),
      from: guest,
      now: 0,
      leadsHere: true,
    });
    expect(teacher).toMatchObject({ source: URL, owner: 'g', studentPerm: false, awaiting: false });
    const student = reduceVideo(asking(), { msg: claim(URL), from: guest, now: 0 });
    expect(student).toMatchObject({ source: URL, studentPerm: true, awaiting: false });
  });

  it('a leader’s sync is trusted whether or not this viewer asked', () => {
    const msg = claim(URL);
    const after = reduceVideo(initialVideoState(false), {
      msg,
      from: admin,
      now: 0,
      leadsHere: true,
    });
    expect(after).toMatchObject({ source: URL, studentPerm: true, owner: 'a' });
  });
});
