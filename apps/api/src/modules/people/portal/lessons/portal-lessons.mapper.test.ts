import { describe, expect, it } from 'vitest';
import { lessonRow, S2 } from '@/modules/people/portal/portal.fakes';
import { externalLink, toPortalLesson, wayIn } from './portal-lessons.mapper';

const win = { opensBeforeMin: 10, closesAfterMin: 15 };
const ctx = (
  now: string,
  over: Partial<{ override: string | null; classroom: boolean }> = {},
) => ({
  academy: { meeting_link_auto: false, trial_lessons_platform: false },
  override: null,
  classroom: true,
  win,
  now: new Date(now),
  ...over,
});
const way = ({ auto = false, classroom = true }: { auto?: boolean; classroom?: boolean } = {}) => ({
  academy: { meeting_link_auto: auto, trial_lessons_platform: auto },
  override: null,
  classroom,
});
const teacher = (meeting_mode: string | null) => ({
  display_name_ar: 'أبرار',
  display_name_en: null,
  meeting_mode,
});

describe('portal lessons mapper', () => {
  it('the way in is the reminders’ rule: the teacher mode, else the academy default; our room for a lesson without a link', () => {
    expect(wayIn(lessonRow({ teacher: teacher('platform') }), way())).toBe('classroom');
    expect(wayIn(lessonRow({ teacher: teacher(null) }), way({ auto: true }))).toBe('classroom');
    expect(wayIn(lessonRow({ teacher: teacher('static') }), way({ auto: true }))).toBe('external');
    expect(wayIn(lessonRow({ teacher: teacher('static'), meeting_link: '  ' }), way())).toBe('classroom');
  });

  it('without LiveKit: a platform lesson has no way in (never the fixed link), a static one keeps its link', () => {
    expect(wayIn(lessonRow({ teacher: teacher('platform') }), way({ classroom: false }))).toBe('none');
    expect(wayIn(lessonRow({ teacher: teacher('static') }), way({ classroom: false }))).toBe('external');
    expect(wayIn(lessonRow({ teacher: teacher('static'), meeting_link: null }), way({ classroom: false }))).toBe('none');
  });

  it("the student's override wins on a one-student lesson only", () => {
    expect(externalLink(lessonRow(), ' https://own.example.org ')).toBe('https://own.example.org');
    expect(externalLink(lessonRow({ lesson_students: [{ student_id: 'a' }, { student_id: S2 }] }), 'https://own.example.org')).toBe('https://meet.example.org/abc');
    expect(externalLink(lessonRow({ meeting_link: null }), null)).toBeNull();
  });

  it('a child alone in a group course goes to the room of the group, never to its own link', () => {
    const alone = lessonRow({ rule: { counted_on: 'seat' } });
    expect(externalLink(alone, 'https://own.example.org')).toBe('https://meet.example.org/abc');
    const own = lessonRow({ rule: { counted_on: 'package' } });
    expect(externalLink(own, 'https://own.example.org')).toBe('https://own.example.org');
  });

  it('whitelists the row: the URL only inside the window, a cancelled lesson has no way in', () => {
    const open = toPortalLesson(lessonRow(), ctx('2026-10-27T16:05:00.000Z'));
    expect(Object.keys(open).sort()).toEqual(['ends_at', 'id', 'meeting_url', 'starts_at', 'status', 'teacher', 'way_in', 'window']);
    expect(open.teacher).toEqual({ display_name_ar: 'أبرار', display_name_en: 'Abrar' });
    expect(open.meeting_url).toBe('https://meet.example.org/abc');
    expect(toPortalLesson(lessonRow(), ctx('2026-10-27T15:00:00.000Z')).meeting_url).toBeNull();
    expect(toPortalLesson(lessonRow(), ctx('2026-10-27T17:00:00.000Z')).window.state).toBe('closed');
    const cancelled = toPortalLesson(lessonRow({ status: 'cancelled_by_admin' }), ctx('2026-10-27T16:05:00.000Z'));
    expect([cancelled.way_in, cancelled.meeting_url]).toEqual(['none', null]);
  });

  it('a platform lesson never carries a URL (the join endpoint admits the student)', () => {
    const row = lessonRow({ teacher: teacher('platform') });
    expect(toPortalLesson(row, ctx('2026-10-27T16:05:00.000Z'))).toMatchObject({ way_in: 'classroom', meeting_url: null });
  });
});
