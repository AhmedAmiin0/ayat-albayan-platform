import { describe, expect, it } from 'vitest';
import { lessonAcademyDefault, usesPlatform, type TeacherMeetingMode } from './meeting-mode';

const MODES: readonly (TeacherMeetingMode | null)[] = [null, 'static', 'platform'];
const BOOLS = [false, true] as const;

const cases = BOOLS.flatMap((auto) =>
  BOOLS.flatMap((trialSwitch) =>
    BOOLS.flatMap((trial) => MODES.map((mode) => ({ auto, trialSwitch, trial, mode }))),
  ),
);

const expected = (c: (typeof cases)[number]): boolean => {
  const academy = c.trial ? c.trialSwitch : c.auto;
  return c.mode === null ? academy : c.mode === 'platform';
};

describe('lessonAcademyDefault: the academy default of one lesson', () => {
  const TRIAL_ONLY = { meeting_link_auto: false, trial_lessons_platform: true };
  const ACADEMY_ONLY = { meeting_link_auto: true, trial_lessons_platform: false };

  it('a trial lesson follows trial_lessons_platform, never meeting_link_auto', () => {
    expect(lessonAcademyDefault('trial', TRIAL_ONLY)).toBe(true);
    expect(lessonAcademyDefault('trial', ACADEMY_ONLY)).toBe(false);
  });

  it('any other package, or a lesson with no rule, follows meeting_link_auto', () => {
    for (const pkg of ['8', '12', null, undefined, 'Trial', '']) {
      expect(lessonAcademyDefault(pkg, TRIAL_ONLY)).toBe(false);
      expect(lessonAcademyDefault(pkg, ACADEMY_ONLY)).toBe(true);
    }
  });

  it.each(cases)('trial=$trial mode=$mode auto=$auto trialSwitch=$trialSwitch', (c) => {
    const switches = { meeting_link_auto: c.auto, trial_lessons_platform: c.trialSwitch };
    const academy = lessonAcademyDefault(c.trial ? 'trial' : '8', switches);
    expect(usesPlatform(c.mode, academy)).toBe(expected(c));
  });
});
