import { describe, expect, it } from 'vitest';
import { teacherReminderCrm } from './teacher-lesson.crm';
import { teacherTemplate } from './teacher-template';

// No short links any more. The reminder's one-line {{2}} carries the lesson's own
// meeting link and the teacher's signed-in report page, both as they are.

const TEACHER = { display_name_ar: 'أ. خالد', tz: 'Africa/Cairo' };
const STUDENTS = [{ name: 'سهيلة', code: 'AB-0101' }];
const LESSON = {
  id: 'L1',
  starts_at: '2026-10-04T14:00:00Z',
  meeting_link: 'https://meet.google.com/abc-defg-hij',
  students: STUDENTS,
};
const ORIGIN = 'https://app.example';
const PAGE = `${ORIGIN}/teacher/report/L1`;
const links = { join: 'join-tok', meet: 'meet-tok', report: { suffix: 'L1', url: PAGE } };

describe('teacherReminderCrm with direct links (the WABA {{2}} on either driver)', () => {
  it('«تقرير الحلقة: <the portal page>» next to the Meet link, still one line', () => {
    const line =
      teacherReminderCrm({ teacher: TEACHER, lesson: LESSON, origin: ORIGIN, links })?.body?.[1] ??
      '';
    expect(line).toBe(
      `الأحد 4 أكتوبر 17:00 · سهيلة (AB-0101) · رابط الحلقة: https://meet.google.com/abc-defg-hij · تقرير الحلقة: ${PAGE}`,
    );
    expect(line).not.toMatch(/[\n\t]| {4}|\/r\//);
  });

  it('our classroom page goes as it is (never shortened)', () => {
    const lesson = { ...LESSON, meeting_link: `${ORIGIN}/classroom/L1` };
    const line = teacherReminderCrm({ teacher: TEACHER, lesson, origin: ORIGIN, links })?.body?.[1];
    expect(line).toContain(`رابط الحلقة: ${ORIGIN}/classroom/L1 · تقرير الحلقة: ${PAGE}`);
  });

  it('no signed links (no secret, a failure): the signed-in report page, as before', () => {
    const line = teacherReminderCrm({ teacher: TEACHER, lesson: LESSON, origin: ORIGIN })
      ?.body?.[1];
    expect(line).toContain(`تقرير الحلقة: ${ORIGIN}/teacher/report/L1`);
  });
});

describe('a platform lesson: the teacher gets our classroom and the Meet link', () => {
  const MEET = LESSON.meeting_link;
  const ROOM = `${ORIGIN}/classroom/L1`;
  const BOTH = `${ROOM} · الرابط الاحتياطي: ${MEET}`;
  const lesson = { ...LESSON, ends_at: '2026-10-04T14:45:00Z', meeting_link: ROOM };
  const platform = { ...lesson, fixed_link: MEET };
  type Lesson = Parameters<typeof teacherTemplate>[0]['lesson'];
  const template = (over: { v3: boolean; lesson?: Lesson }) =>
    teacherTemplate({ teacher: TEACHER, lesson: platform, origin: ORIGIN, links, ...over });

  it('teacher_lesson_v3: {{6}} names both, the join button stays the signed token', () => {
    expect(template({ v3: true })).toMatchObject({
      key: 'teacher_lesson_v3',
      params: { '6': BOTH, buttons: ['join-tok', 'L1'] },
    });
  });

  it('the older reminder: the plain template with both links, never the Meet button variant', () => {
    const t = template({ v3: false });
    expect(t.key).toBe('teacher_lesson_reminder');
    expect(t.params['2']).toContain(`رابط الحلقة: ${BOTH}`);
  });

  it('the CRM line names both before the report page', () => {
    const crm = teacherReminderCrm({ teacher: TEACHER, lesson: platform, origin: ORIGIN, links });
    expect(crm?.body?.[1]).toContain(`رابط الحلقة: ${BOTH} · تقرير الحلقة: ${PAGE}`);
  });

  it('a static lesson (no stored link kept): its own link alone, as before', () => {
    expect(template({ v3: true, lesson: { ...lesson, meeting_link: MEET } }).params['6']).toBe(MEET);
  });

  it('a platform lesson without LiveKit (no classroom link sent): v3 still names both', () => {
    const bare = { ...platform, meeting_link: null };
    expect(template({ v3: true, lesson: bare }).params['6']).toBe(BOTH);
  });
});
