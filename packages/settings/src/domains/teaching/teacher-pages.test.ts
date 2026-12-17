import { describe, expect, it } from 'vitest';
import { PUBLIC_SETTING_DEFAULTS } from '../../public';
import { SETTINGS_REGISTRY } from '../../registry';
import { VALUE_GROUPS } from '../../value-groups';
import { TEACHER_PAGE_KEYS, TEACHER_PAGE_SWITCH, teacherGateOpen, teacherPageOn } from './teacher-pages';

const off = { ...PUBLIC_SETTING_DEFAULTS };

describe('teacher page switches (owner 2026-11-13)', () => {
  it('five public bool switches, off by default, in «القيم» › صفحات المعلم', () => {
    expect(Object.values(TEACHER_PAGE_SWITCH).sort()).toEqual([...TEACHER_PAGE_KEYS].sort());
    for (const key of TEACHER_PAGE_KEYS) {
      expect(SETTINGS_REGISTRY[key]).toMatchObject({ type: 'bool', default: false, public: true, group: 'teachers' });
      expect(PUBLIC_SETTING_DEFAULTS[key]).toBe(false);
    }
    expect(VALUE_GROUPS.teachers).toEqual([
      'teacher_earnings_enabled',
      'teacher_statements_enabled',
      'teacher_feedback_enabled',
    ]);
  });

  it('each page reads its own switch only', () => {
    const config = { ...off, teacher_earnings_enabled: true, teacher_chats_enabled: true };
    expect(teacherPageOn(config, 'earnings')).toBe(true);
    expect(teacherPageOn(config, 'statements')).toBe(false);
    expect(teacherPageOn(off, 'chats')).toBe(false);
  });

  it('a gated route opens with its switch', () => {
    expect(teacherGateOpen(off, 'feedback')).toBe(false);
    expect(teacherGateOpen({ ...off, teacher_feedback_enabled: true }, 'feedback')).toBe(true);
  });

  it('the meetings switches are retired: the meetings.* permission keys gate the buttons', () => {
    const keys: readonly string[] = Object.keys(SETTINGS_REGISTRY);
    expect(keys).not.toContain('teacher_internal_meetings_enabled');
    expect(keys).not.toContain('teacher_scheduled_meetings_enabled');
    expect(Object.keys(TEACHER_PAGE_SWITCH)).not.toContain('internalMeetings');
  });
});
