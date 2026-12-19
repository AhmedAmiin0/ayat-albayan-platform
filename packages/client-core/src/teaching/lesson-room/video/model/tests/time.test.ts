import { describe, expect, it } from 'vitest';
import { initialVideoState, needsSeek, positionAt, videoAnswererOf } from '..';

const base = { ...initialVideoState(), pos: 10, at: 1000 };

describe('positionAt', () => {
  it('runs on from the anchor while playing and holds while paused', () => {
    expect(positionAt({ ...base, on: true }, 4000)).toBe(13);
    expect(positionAt({ ...base, on: false }, 4000)).toBe(10);
    expect(positionAt({ ...base, on: true }, 0)).toBe(10);
    expect(positionAt({ ...base, on: true, pos: 86_399 }, 10_000)).toBe(86_400);
  });
});

describe('needsSeek', () => {
  it('seeks only beyond 2 s either way', () => {
    expect(needsSeek(10, 12)).toBe(false);
    expect(needsSeek(10, 12.1)).toBe(true);
    expect(needsSeek(12.1, 10)).toBe(true);
  });
});

describe('videoAnswererOf', () => {
  const room = [
    { identity: 'z-teacher', role: 'teacher' as const },
    { identity: 'a-admin', role: 'admin' as const },
    { identity: 'b-guest', role: 'guest' as const },
    { identity: 'c-guardian', role: 'guardian' as const },
  ];

  it('a leader answers before a student opener, so the permission comes from a leader', () => {
    expect(videoAnswererOf(room, { asker: 'b-guest', owner: 'b-guest' })).toBe('z-teacher');
    expect(videoAnswererOf(room, { asker: 'c-guardian', owner: 'b-guest' })).toBe('z-teacher');
  });

  it('with no leader left, the student opener answers', () => {
    const noLeader = room.slice(2);
    expect(videoAnswererOf(noLeader, { asker: 'z-teacher', owner: 'b-guest' })).toBe('b-guest');
  });

  it('else the teacher, then an admin, then anyone but a guardian', () => {
    expect(videoAnswererOf(room, { asker: 'b-guest', owner: null })).toBe('z-teacher');
    expect(videoAnswererOf(room, { asker: 'z-teacher', owner: 'gone' })).toBe('a-admin');
    expect(videoAnswererOf(room.slice(2), { asker: 'x', owner: null })).toBe('b-guest');
    expect(videoAnswererOf(room.slice(3), { asker: 'x', owner: null })).toBeNull();
  });
});
