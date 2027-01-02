import type { AcademyMeetingSwitches } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { lessonRow, TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { toLessonView } from '@/modules/teaching/lessons/lessons.mapper';

// platform_classroom of a trial follows settings.trial_lessons_platform, not meeting_link_auto.
const TRIAL_ON: AcademyMeetingSwitches = { trial_lessons_platform: true, meeting_link_auto: false };
const TRIAL_OFF: AcademyMeetingSwitches = {
  trial_lessons_platform: false,
  meeting_link_auto: true,
};
const teacher = (meeting_mode: string | null) => ({
  id: TEACHER_ID,
  display_name_ar: 'أبرار',
  display_name_en: null,
  tz: 'Africa/Cairo',
  meeting_mode,
});
const platformOf = (
  lesson: { pkg: '8' | 'trial' | null; mode: string | null },
  academy?: AcademyMeetingSwitches,
) => {
  const rule = { byday: [0], package: lesson.pkg };
  const row = lessonRow({ rule, teacher: teacher(lesson.mode) });
  return toLessonView(row, { role: 'admin', seq: new Map(), academy }).platform_classroom;
};

describe('toLessonView — platform_classroom of a trial lesson', () => {
  it('trial switch on, academy off, no teacher mode: our classroom', () => {
    expect(platformOf({ pkg: 'trial', mode: null }, TRIAL_ON)).toBe(true);
  });

  it('trial switch off, academy on: the fixed link', () => {
    expect(platformOf({ pkg: 'trial', mode: null }, TRIAL_OFF)).toBe(false);
  });

  it('a non-trial lesson ignores the trial switch', () => {
    expect(platformOf({ pkg: '8', mode: null }, TRIAL_ON)).toBe(false);
    expect(platformOf({ pkg: null, mode: null }, TRIAL_OFF)).toBe(true);
  });

  it("the teacher's explicit mode wins over both switches", () => {
    expect(platformOf({ pkg: 'trial', mode: 'static' }, TRIAL_ON)).toBe(false);
    expect(platformOf({ pkg: 'trial', mode: 'platform' }, TRIAL_OFF)).toBe(true);
  });

  it('no switches given: both read as off', () => {
    expect(platformOf({ pkg: 'trial', mode: null })).toBe(false);
  });
});
