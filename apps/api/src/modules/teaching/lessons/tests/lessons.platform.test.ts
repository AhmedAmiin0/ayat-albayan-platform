import { describe, expect, it } from 'vitest';
import { lessonRow } from '@/modules/teaching/lessons/lessons.fakes';
import { platformClassroom } from '@/modules/teaching/lessons/lessons.platform';
import type { LessonRow } from '@/modules/teaching/lessons/store/lesson-row';

type Pkg = NonNullable<LessonRow['rule']>['package'];
const TRIAL_ON = { meeting_link_auto: false, trial_lessons_platform: true };
const withMode = (mode: string | null, pkg: Pkg): LessonRow => {
  const row = lessonRow();
  const teacher = row.teacher && { ...row.teacher, meeting_mode: mode };
  return { ...row, teacher, rule: { byday: [1], package: pkg } };
};

describe('platformClassroom: where one lesson is held', () => {
  it('without the academy switches a teacher with no mode is on Meet', () => {
    expect(platformClassroom(withMode(null, 'trial'))).toBe(false);
  });

  it('a trial follows the trial switch, a package lesson meeting_link_auto', () => {
    expect(platformClassroom(withMode(null, 'trial'), TRIAL_ON)).toBe(true);
    expect(platformClassroom(withMode(null, '8'), TRIAL_ON)).toBe(false);
  });

  it("the teacher's own mode wins over both switches", () => {
    expect(platformClassroom(withMode('static', 'trial'), TRIAL_ON)).toBe(false);
    expect(platformClassroom(withMode('platform', '8'))).toBe(true);
  });
});
