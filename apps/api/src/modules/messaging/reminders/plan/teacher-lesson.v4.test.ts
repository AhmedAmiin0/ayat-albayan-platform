import { describe, expect, it } from 'vitest';
import { teacherTemplate } from './teacher-template';

// teacher_lesson_v4 (docs/71 Part 0): the Meet and report buttons; our classroom only in the text.

const TEACHER = { display_name_ar: 'أ. خالد', tz: 'Africa/Cairo' };
const ORIGIN = 'https://app.example';
const MEET = 'https://meet.google.com/abc-defg-hij';
const ROOM = `${ORIGIN}/classroom/L1`;
const links = {
  join: 'join-tok',
  meet: 'meet-tok',
  report: { suffix: 'L1', url: `${ORIGIN}/teacher/report/L1` },
};
const base = {
  id: 'L1',
  starts_at: '2026-10-04T14:00:00Z',
  ends_at: '2026-10-04T14:45:00Z',
  students: [{ name: 'سهيلة', code: 'AB-0101' }],
};
/** As sentLinks gives them: a platform lesson keeps its stored link as fixed_link. */
const platform = { ...base, meeting_link: ROOM, fixed_link: MEET };
const fixed = { ...base, meeting_link: MEET };
type Lesson = Parameters<typeof teacherTemplate>[0]['lesson'];
const template = (lesson: Lesson, approved: { v3: boolean; v4?: boolean }) =>
  teacherTemplate({ teacher: TEACHER, lesson, origin: ORIGIN, links, ...approved });

describe('teacherTemplate: teacher_lesson_v4 once approved', () => {
  it('a platform lesson: {{6}} names our classroom; buttons [meet token, lesson id]', () => {
    const t = template(platform, { v3: true, v4: true });
    expect(t.key).toBe('teacher_lesson_v4');
    expect(t.params['6']).toBe(`غرفة الأكاديمية: ${ROOM} · وزر «Google Meet» رابط احتياطي`);
    expect(t.params.buttons).toEqual(['meet-tok', 'L1']);
    expect(t.params).toMatchObject({ '1': 'أ. خالد', '3': 'AB-0101', '5': '45 دقيقة' });
  });

  it('a static lesson: {{6}} points at the Meet button, never at our classroom', () => {
    const t = template(fixed, { v3: false, v4: true });
    expect(t.key).toBe('teacher_lesson_v4');
    expect(t.params['6']).toBe('عبر زر «Google Meet» أدناه');
    expect(JSON.stringify(t.params)).not.toContain('/classroom/');
  });

  it('a platform lesson without LiveKit (no classroom sent) names the Meet button only', () => {
    const t = template({ ...platform, meeting_link: null }, { v3: true, v4: true });
    expect([t.key, t.params['6']]).toEqual(['teacher_lesson_v4', 'عبر زر «Google Meet» أدناه']);
  });

  it('not approved: today’s v3 path, unchanged', () => {
    const t = template(platform, { v3: true, v4: false });
    expect(t.key).toBe('teacher_lesson_v3');
    expect(t.params.buttons).toEqual(['join-tok', 'L1']);
  });

  it('no usable stored link keeps v3: none kept, our classroom only, or a refused link', () => {
    const none = { ...platform, fixed_link: null };
    const roomOnly = { ...base, meeting_link: ROOM };
    const evil = { ...platform, fixed_link: 'https://u:p@evil.example/x' };
    for (const lesson of [none, roomOnly, evil]) {
      expect(template(lesson, { v3: true, v4: true }).key).toBe('teacher_lesson_v3');
    }
    expect(template(none, { v3: false, v4: true }).key).toBe('teacher_lesson_reminder');
  });

  it('no signed links or no origin: never v4', () => {
    const bare = { teacher: TEACHER, lesson: platform, v3: false, v4: true };
    expect(teacherTemplate({ ...bare, origin: ORIGIN }).key).toBe('teacher_lesson_reminder');
    expect(teacherTemplate({ ...bare, origin: '', links }).key).toBe('teacher_lesson_reminder');
  });
});
