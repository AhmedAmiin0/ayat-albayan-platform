import { describe, expect, it } from 'vitest';
import { at, sampleLesson } from '@/modules/messaging/reminders/reminders.fakes';
import { familyLink } from './family-link';
import { sentLinks, type RoomContext } from './reminders.links';
import { planReminders } from './reminders.plan';
import type { TeacherLinks } from './teacher-lesson.crm';

// A platform lesson keeps the Google Meet link for families (docs/71 Part 3); only the teacher
// gets our classroom first. Invented data (reminders.fakes).

const ORIGIN = 'https://app.example';
const MEET = 'https://meet.google.com/abc-defg-hij';
const ROOM = `${ORIGIN}/classroom/lesson-1`;
const CTX: RoomContext = { auto: false, livekit: true, joinOk: true, origin: ORIGIN };
const teacher = (meeting_mode: string) => ({
  id: 't-1',
  display_name_ar: 'هدى',
  phone_e164: '+966500000201',
  tz: 'Asia/Riyadh',
  meeting_mode,
});
const coded = (over: Parameters<typeof sampleLesson>[0]) => {
  const lesson = sampleLesson(over);
  return { ...lesson, students: lesson.students.map((s, i) => ({ ...s, code: `AB-010${i}` })) };
};
const platform = coded({ meeting_link: MEET, teacher: teacher('platform') });
const PAGE = `${ORIGIN}/teacher/report/lesson-1`;
const tokens: TeacherLinks = { join: 'join-tok', meet: 'meet-tok', report: { suffix: 'x', url: PAGE } };
const links: ReadonlyMap<string, TeacherLinks> = new Map([['lesson-1', tokens]]);

const rowsFor = (lesson = platform, ctx = CTX) =>
  planReminders({
    lessons: sentLinks([lesson], ctx),
    minutesBefore: 60,
    dayBefore: false,
    origin: ORIGIN,
    teacherLinks: links,
    teacherVersions: { v3: true, v4: false },
    now: at('2026-10-04T13:00:00Z'),
  });
const guardianOf = (rows: ReturnType<typeof rowsFor>) => rows[0];
const teacherOf = (rows: ReturnType<typeof rowsFor>) => rows[2];

describe('the guardian reminder of a platform lesson keeps the stored Meet link', () => {
  it.each([
    ['with LiveKit', CTX],
    ['without LiveKit', { ...CTX, livekit: false }],
    ['under the academy default', { ...CTX, auto: true }],
  ])('%s: lesson_reminder_meet with the Meet code', (_name, ctx) => {
    const row = guardianOf(rowsFor(platform, ctx));
    expect([row?.template_key, row?.template_params.button]).toEqual([
      'lesson_reminder_meet',
      'abc-defg-hij',
    ]);
  });

  it('the teacher still gets our classroom first and Meet as the backup', () => {
    const row = teacherOf(rowsFor());
    expect(row?.template_key).toBe('teacher_lesson_v3');
    expect(row?.template_params['6']).toBe(`${ROOM} · الرابط الاحتياطي: ${MEET}`);
  });

  it('a platform lesson without a stored link: the plain reminder, never our classroom', () => {
    const row = guardianOf(rowsFor({ ...platform, meeting_link: null }));
    expect([row?.template_key, row?.template_params.button]).toEqual([
      'lesson_reminder_plain',
      undefined,
    ]);
  });

  it('a static lesson is unchanged: its own Meet link to both', () => {
    const rows = rowsFor(coded({ meeting_link: MEET, teacher: teacher('static') }));
    expect(guardianOf(rows)?.template_key).toBe('lesson_reminder_meet');
    expect(teacherOf(rows)?.template_params['6']).toBe(MEET);
  });
});

describe('familyLink', () => {
  it('a platform lesson: its stored link, whatever the teacher is sent', () => {
    expect(familyLink({ meeting_link: ROOM, fixed_link: MEET })).toBe(MEET);
    expect(familyLink({ meeting_link: null, fixed_link: MEET })).toBe(MEET);
    expect(familyLink({ meeting_link: ROOM, fixed_link: null })).toBeNull();
  });

  it('a static lesson: the link it is sent (its own, or our room once the family link can go)', () => {
    expect(familyLink({ meeting_link: MEET })).toBe(MEET);
    expect(familyLink({ meeting_link: ROOM })).toBe(ROOM);
    expect(familyLink({ meeting_link: null })).toBeNull();
  });
});
