import { describe, expect, it } from 'vitest';
import { meetLink, meetTarget, type JoinLesson } from './join-target';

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

describe('meetLink (teacher_lesson_v4’s Meet button)', () => {
  it('a static lesson: its usable stored link', () => {
    expect(meetLink(lesson({ meeting_mode: 'static' }), false)).toBe(MEET);
    expect(meetLink(lesson({ meeting_mode: null }), false)).toBe(MEET);
  });

  it('a platform lesson: none, so no Meet button goes and v3 names our classroom', () => {
    expect(meetLink(lesson(), false)).toBeNull();
    expect(meetLink(lesson({ meeting_mode: null }), true)).toBeNull();
  });

  it('no usable stored link: null (the caller keeps v3)', () => {
    const ftp = lesson({ meeting_mode: 'static', meeting_link: 'ftp://x.example' });
    expect(meetLink(ftp, false)).toBeNull();
  });
});
