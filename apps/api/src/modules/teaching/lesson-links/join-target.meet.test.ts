import { describe, expect, it } from 'vitest';
import { meetParts, meetTarget, type JoinLesson } from './join-target';

const T = '00000000-0000-4000-8000-0000000000b1';
const MEET = 'https://meet.google.com/abc-defg-hij';
const lesson = (over: Partial<JoinLesson> = {}): JoinLesson => ({
  id: 'L1',
  teacher_id: T,
  status: 'scheduled',
  ends_at: '2026-11-06T12:30:00Z',
  meeting_link: MEET,
  meeting_mode: 'platform',
  ...over,
});
const ctx = { teacherId: T, now: new Date('2026-11-06T11:55:00Z') };

describe('meetTarget (GET /meet/:token)', () => {
  it('the lesson’s stored link, on a platform lesson too (never our classroom)', () => {
    expect(meetTarget(lesson(), ctx)).toBe(MEET);
    expect(meetTarget(lesson({ meeting_mode: 'static' }), ctx)).toBe(MEET);
  });

  it('null without a usable stored link: none, credentials, or another scheme', () => {
    expect(meetTarget(lesson({ meeting_link: null }), ctx)).toBeNull();
    expect(meetTarget(lesson({ meeting_link: 'https://u:p@evil.example/x' }), ctx)).toBeNull();
    expect(meetTarget(lesson({ meeting_link: 'javascript:alert(1)' }), ctx)).toBeNull();
  });

  it('null: no lesson, another teacher’s now, cancelled or moved, or long over', () => {
    expect(meetTarget(null, ctx)).toBeNull();
    const other = '00000000-0000-4000-8000-0000000000b2';
    expect(meetTarget(lesson({ teacher_id: other }), ctx)).toBeNull();
    expect(meetTarget(lesson({ status: 'cancelled_by_teacher' }), ctx)).toBeNull();
    expect(meetTarget(lesson(), { ...ctx, now: new Date('2026-11-06T14:30:00Z') })).toBeNull();
  });
});

describe('meetParts (teacher_lesson_v4’s place and Meet button)', () => {
  const room = { auto: false, origin: 'https://app.example' };

  it('a platform lesson names our classroom and keeps its stored link for the button', () => {
    const parts = meetParts(lesson(), room);
    expect(parts).toEqual({ classroom: 'https://app.example/classroom/L1', stored: MEET });
  });

  it('a static lesson names no classroom', () => {
    expect(meetParts(lesson({ meeting_mode: 'static' }), room)).toEqual({
      classroom: null,
      stored: MEET,
    });
    expect(meetParts(lesson({ meeting_mode: null }), room).classroom).toBeNull();
  });

  it('no usable stored link: stored is null (the caller keeps v3)', () => {
    expect(meetParts(lesson({ meeting_link: 'ftp://x.example' }), room).stored).toBeNull();
  });
});
