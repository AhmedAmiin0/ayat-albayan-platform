import { describe, expect, it } from 'vitest';
import { lessonRow, S2 } from '@/modules/people/portal/portal.fakes';
import { externalLink, toPortalLesson, wayIn } from './portal-lessons.mapper';

const win = { opensBeforeMin: 10, closesAfterMin: 15 };
const ctx = (
  now: string,
  over: Partial<{
    academyAuto: boolean;
    inApp: boolean;
    override: string | null;
    classroom: boolean;
  }> = {},
) => ({
  academyAuto: false,
  inApp: true,
  override: null,
  classroom: true,
  win,
  now: new Date(now),
  ...over,
});
const way = (over: { academyAuto?: boolean; inApp?: boolean; classroom?: boolean } = {}) => ({
  academyAuto: false,
  inApp: true,
  override: null,
  classroom: true,
  ...over,
});
const teacher = (meeting_mode: string | null) => ({
  display_name_ar: 'أبرار',
  display_name_en: null,
  meeting_mode,
});

describe('portal lessons mapper', () => {
  it('family_meetings_in_app on + LiveKit: a platform lesson (teacher mode, else academy) is our classroom', () => {
    expect(wayIn(lessonRow({ teacher: teacher('platform') }), way())).toBe('classroom');
    expect(wayIn(lessonRow({ teacher: teacher(null) }), way({ academyAuto: true }))).toBe('classroom');
    expect(wayIn(lessonRow({ teacher: teacher('static') }), way({ academyAuto: true }))).toBe('external');
  });

  it('family_meetings_in_app off: a platform lesson keeps its stored link (docs/71 Part 3)', () => {
    const platform = lessonRow({ teacher: teacher('platform') });
    expect(wayIn(platform, way({ inApp: false }))).toBe('external');
    expect(wayIn(lessonRow({ teacher: teacher(null) }), way({ academyAuto: true, inApp: false }))).toBe('external');
    expect(wayIn(lessonRow({ teacher: teacher('platform'), meeting_link: null }), way({ inApp: false }))).toBe('none');
  });

  it('without LiveKit: every lesson keeps its stored link, never our classroom', () => {
    expect(wayIn(lessonRow({ teacher: teacher('platform') }), way({ classroom: false }))).toBe('external');
    expect(wayIn(lessonRow({ teacher: teacher('static') }), way({ classroom: false }))).toBe('external');
    expect(wayIn(lessonRow({ teacher: teacher('static'), meeting_link: null }), way({ classroom: false }))).toBe('none');
  });

  it('a static lesson without a link has no way in: our classroom is only for platform lessons', () => {
    expect(wayIn(lessonRow({ teacher: teacher('static'), meeting_link: '  ' }), way())).toBe('none');
  });

  it("the student's override wins on a one-student lesson only", () => {
    expect(externalLink(lessonRow(), ' https://own.example.org ')).toBe('https://own.example.org');
    expect(externalLink(lessonRow({ lesson_students: [{ student_id: 'a' }, { student_id: S2 }] }), 'https://own.example.org')).toBe('https://meet.example.org/abc');
    expect(externalLink(lessonRow({ meeting_link: null }), null)).toBeNull();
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

  it('a classroom lesson never carries a URL (the join endpoint admits the student)', () => {
    const row = lessonRow({ teacher: teacher('platform') });
    expect(toPortalLesson(row, ctx('2026-10-27T16:05:00.000Z'))).toMatchObject({ way_in: 'classroom', meeting_url: null });
  });

  it('a platform lesson with the family setting off carries its Meet link while open', () => {
    const row = lessonRow({ teacher: teacher('platform') });
    const at = ctx('2026-10-27T16:05:00.000Z', { inApp: false });
    expect(toPortalLesson(row, at)).toMatchObject({ way_in: 'external', meeting_url: 'https://meet.example.org/abc' });
  });
});
