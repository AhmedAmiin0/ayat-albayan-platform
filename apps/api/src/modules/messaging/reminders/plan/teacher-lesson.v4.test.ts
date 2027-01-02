import { describe, expect, it } from 'vitest';
import { teacherTemplate } from './teacher-template';

// teacher_lesson_v4 (docs/71 Part 0): the Meet and report buttons, only on a static lesson.

const TEACHER = { display_name_ar: 'أ. خالد', tz: 'Africa/Cairo' };
const ORIGIN = 'https://app.example';
const MEET = 'https://meet.google.com/abc-defg-hij';
const ROOM = `${ORIGIN}/classroom/L1`;
const JOIN = 'https://api.example/join/page-tok';
const links = {
  join: 'join-tok',
  joinUrl: JOIN,
  meet: 'meet-tok',
  report: { suffix: 'L1', url: `${ORIGIN}/teacher/report/L1` },
};
const base = {
  id: 'L1',
  starts_at: '2026-10-04T14:00:00Z',
  ends_at: '2026-10-04T14:45:00Z',
  students: [{ name: 'سهيلة', code: 'AB-0101' }],
};
/** As sentLinks gives them: a platform lesson names our classroom (none without LiveKit). */
const platform = { ...base, meeting_link: ROOM };
const fixed = { ...base, meeting_link: MEET };
type Lesson = Parameters<typeof teacherTemplate>[0]['lesson'];
const template = (lesson: Lesson, approved: { v3: boolean; v4?: boolean }) =>
  teacherTemplate({ teacher: TEACHER, lesson, origin: ORIGIN, links, ...approved });

describe('teacherTemplate: teacher_lesson_v4 once approved', () => {
  it('a static lesson: {{6}} points at the Meet button, never at our classroom', () => {
    const t = template(fixed, { v3: false, v4: true });
    expect(t.key).toBe('teacher_lesson_v4');
    expect(t.params['6']).toBe('عبر زر «Google Meet» أدناه');
    expect(t.params.buttons).toEqual(['meet-tok', 'L1']);
    expect(t.params).toMatchObject({ '1': 'أ. خالد', '3': 'AB-0101', '5': '45 دقيقة' });
    expect(JSON.stringify(t.params)).not.toContain('/classroom/');
  });

  it('a platform lesson never goes as v4 (no Meet button): v3 with our classroom alone', () => {
    const t = template(platform, { v3: true, v4: true });
    expect(t).toMatchObject({ key: 'teacher_lesson_v3', params: { '6': JOIN, buttons: ['join-tok', 'L1'] } });
    expect(JSON.stringify(t.params)).not.toContain(MEET);
  });

  it('a platform lesson without LiveKit (no classroom sent) never goes as v4 either', () => {
    expect(template({ ...platform, meeting_link: null }, { v3: true, v4: true }).key).toBe('teacher_lesson_v3');
  });

  it('not approved: today’s v3 path, unchanged', () => {
    const t = template(fixed, { v3: true, v4: false });
    expect(t.key).toBe('teacher_lesson_v3');
    expect(t.params.buttons).toEqual(['join-tok', 'L1']);
  });

  it('no usable stored link keeps v3: our classroom only, no link, or a refused link', () => {
    const none = { ...base, meeting_link: null };
    const evil = { ...base, meeting_link: 'https://u:p@evil.example/x' };
    for (const lesson of [platform, none, evil]) {
      expect(template(lesson, { v3: true, v4: true }).key).toBe('teacher_lesson_v3');
    }
    expect(template(none, { v3: false, v4: true }).key).toBe('teacher_lesson_reminder');
  });

  it('no signed links or no origin: never v4', () => {
    const bare = { teacher: TEACHER, lesson: fixed, v3: false, v4: true };
    expect(teacherTemplate({ ...bare, origin: ORIGIN }).key).toBe('teacher_lesson_reminder_meet');
    expect(teacherTemplate({ ...bare, origin: '', links }).key).toBe('teacher_lesson_reminder_meet');
  });
});
