import { describe, expect, it } from 'vitest';
import { sampleLesson } from '@/modules/messaging/reminders/reminders.fakes';
import { sentLinks } from './reminders.links';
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
/** The signed link on the api host, which the installed staff app opens. */
const JOIN = 'https://api.example/join/page-tok';
const links = {
  ...{ join: 'join-tok', joinUrl: JOIN, meet: 'meet-tok' },
  report: { suffix: 'L1', url: PAGE },
};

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

  it('our classroom goes as the signed link the staff app opens (never shortened)', () => {
    const lesson = { ...LESSON, meeting_link: `${ORIGIN}/classroom/L1` };
    const line = teacherReminderCrm({ teacher: TEACHER, lesson, origin: ORIGIN, links })?.body?.[1];
    expect(line).toContain(`رابط الحلقة: ${JOIN} · تقرير الحلقة: ${PAGE}`);
    expect(line).not.toContain('/classroom/');
  });

  it('our classroom without a signed address (no secret, no api address): its web page', () => {
    const page = `${ORIGIN}/classroom/L1`;
    const base = { teacher: TEACHER, origin: ORIGIN };
    for (const given of [{}, { links: { ...links, joinUrl: null } }]) {
      const room = { ...LESSON, meeting_link: page };
      const none = { ...LESSON, meeting_link: null };
      for (const lesson of [room, none]) {
        const crm = teacherReminderCrm({ ...base, ...given, lesson });
        expect(crm?.body?.[1]).toContain(`رابط الحلقة: ${page} · `);
      }
    }
  });

  it('no signed links (no secret, a failure): the signed-in report page, as before', () => {
    const line = teacherReminderCrm({ teacher: TEACHER, lesson: LESSON, origin: ORIGIN })
      ?.body?.[1];
    expect(line).toContain(`تقرير الحلقة: ${ORIGIN}/teacher/report/L1`);
  });
});

describe('a platform lesson: our classroom alone, never the Meet link (meta and crm drivers)', () => {
  const MEET = LESSON.meeting_link;
  const ROOM = JOIN;
  const teacher = { ...TEACHER, id: 't-1', phone_e164: '+966500000201' };
  const students = [{ id: 's-1', name: 'سهيلة', code: 'AB-0101', guardian: null }];
  const ctx = { auto: false, livekit: true, joinOk: false, origin: ORIGIN };
  /** The lesson as sentLinks hands it to the teacher's reminder. */
  const sent = (meeting_mode: string, livekit = true) => {
    const over = { meeting_link: MEET, students, teacher: { ...teacher, meeting_mode } };
    const lesson = sampleLesson(over);
    return sentLinks([lesson], { ...ctx, livekit })[0] ?? lesson;
  };
  type Lesson = Parameters<typeof teacherTemplate>[0]['lesson'];
  const template = (lesson: Lesson, approved: { v3: boolean; v4?: boolean }) =>
    teacherTemplate({ teacher, lesson, origin: ORIGIN, links, ...approved });

  it('teacher_lesson_v3: {{6}} is our classroom alone, by a signed link beside the button’s', () => {
    const t = template(sent('platform'), { v3: true });
    expect(t).toMatchObject({ key: 'teacher_lesson_v3', params: { '6': ROOM, buttons: ['join-tok', 'L1'] } });
    expect(JSON.stringify(t.params)).not.toContain(MEET);
  });

  it('teacher_lesson_v4 approved: no Meet button, the reminder goes as v3', () => {
    expect(template(sent('platform'), { v3: true, v4: true }).key).toBe('teacher_lesson_v3');
  });

  it('the older reminder (meta driver): the plain template naming our classroom alone', () => {
    const t = template(sent('platform'), { v3: false });
    expect(t.key).toBe('teacher_lesson_reminder');
    expect(t.params['2']).toContain(`رابط الحلقة: ${ROOM}`);
    expect(JSON.stringify(t.params)).not.toContain(MEET);
  });

  it('the older reminder of a lesson with no link names none, signed links or not', () => {
    const none = { ...sent('static'), meeting_link: null };
    const text = template(none, { v3: false }).params['2'];
    expect(text).toMatch(/ — سهيلة$/);
  });

  it('the CRM line (crm driver): our classroom alone before the report page', () => {
    const crm = teacherReminderCrm({ teacher, lesson: sent('platform'), origin: ORIGIN, links });
    expect(crm?.body?.[1]).toContain(`رابط الحلقة: ${ROOM} · تقرير الحلقة: ${PAGE}`);
    expect(JSON.stringify(crm)).not.toContain(MEET);
  });

  it('without LiveKit: v3 still names our classroom, never the Meet link', () => {
    expect(template(sent('platform', false), { v3: true }).params['6']).toBe(ROOM);
  });

  it('a static lesson keeps its Meet link as before, in every version', () => {
    const fixed = sent('static');
    expect(template(fixed, { v3: true }).params['6']).toBe(MEET);
    expect(template(fixed, { v3: false }).key).toBe('teacher_lesson_reminder_meet');
    expect(template(fixed, { v3: true, v4: true }).key).toBe('teacher_lesson_v4');
    const crm = teacherReminderCrm({ teacher, lesson: fixed, origin: ORIGIN, links });
    expect(crm?.body?.[1]).toContain(`رابط الحلقة: ${MEET} · تقرير الحلقة: ${PAGE}`);
  });
});
