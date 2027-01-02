import { describe, expect, it } from 'vitest';
import { meetLink, meetTarget, type JoinLesson } from './join-target';

const OFF = { meeting_link_auto: false, trial_lessons_platform: false };
const ON = { meeting_link_auto: true, trial_lessons_platform: true };
const T = '00000000-0000-4000-8000-0000000000b1';
const MEET = 'https://meet.google.com/abc-defg-hij';
const lesson = (over: Partial<JoinLesson> = {}): JoinLesson => ({
  id: 'L1',
  teacher_id: T,
  status: 'scheduled',
  ends_at: '2026-11-06T12:30:00Z',
  meeting_link: MEET,
  meeting_mode: 'platform',
  package: null,
  ...over,
});
const ORIGIN = 'https://app.example';
const ROOM = 'https://app.example/classroom/L1';
const ctx = { teacherId: T, now: new Date('2026-11-06T11:55:00Z'), academy: OFF, origin: ORIGIN };
const fixed = (over: Partial<JoinLesson> = {}) => lesson({ meeting_mode: 'static', ...over });

describe('meetTarget (GET /meet/:token)', () => {
  it('a platform lesson: our classroom, never its stored Meet link', () => {
    expect(meetTarget(lesson(), ctx)).toBe(ROOM);
    expect(meetTarget(lesson({ meeting_mode: null }), { ...ctx, academy: ON })).toBe(ROOM);
    expect(meetTarget(lesson({ meeting_link: null }), ctx)).toBe(ROOM);
  });

  it('a platform lesson with no web origin configured: null, never Meet', () => {
    expect(meetTarget(lesson(), { ...ctx, origin: '' })).toBeNull();
  });

  it('a static lesson: its stored link, as before', () => {
    expect(meetTarget(fixed(), ctx)).toBe(MEET);
    expect(meetTarget(lesson({ meeting_mode: null }), ctx)).toBe(MEET);
  });

  it('a static lesson without a usable stored link: null (none, credentials, another scheme)', () => {
    expect(meetTarget(fixed({ meeting_link: null }), ctx)).toBeNull();
    expect(meetTarget(fixed({ meeting_link: 'https://u:p@evil.example/x' }), ctx)).toBeNull();
    expect(meetTarget(fixed({ meeting_link: 'javascript:alert(1)' }), ctx)).toBeNull();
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
    expect(meetLink(lesson({ meeting_mode: 'static' }), OFF)).toBe(MEET);
    expect(meetLink(lesson({ meeting_mode: null }), OFF)).toBe(MEET);
  });

  it('a platform lesson: none, so no Meet button goes and v3 names our classroom', () => {
    expect(meetLink(lesson(), OFF)).toBeNull();
    expect(meetLink(lesson({ meeting_mode: null }), ON)).toBeNull();
  });

  it('no usable stored link: null (the caller keeps v3)', () => {
    const ftp = lesson({ meeting_mode: 'static', meeting_link: 'ftp://x.example' });
    expect(meetLink(ftp, OFF)).toBeNull();
  });
});
