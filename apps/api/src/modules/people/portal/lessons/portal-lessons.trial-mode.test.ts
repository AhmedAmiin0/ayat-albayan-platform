import { describe, expect, it } from 'vitest';
import { lessonRow } from '@/modules/people/portal/portal.fakes';
import { wayIn } from './portal-lessons.mapper';

const switches = (trial: boolean, auto: boolean) => ({
  meeting_link_auto: auto,
  trial_lessons_platform: trial,
});
const ctx = (trial: boolean, auto: boolean) => ({
  academy: switches(trial, auto),
  override: null,
  classroom: true,
});
const row = (pkg: string | null, meeting_mode: string | null = null) =>
  lessonRow({
    teacher: { display_name_ar: 'أبرار', display_name_en: null, meeting_mode },
    rule: pkg === null ? null : { package: pkg },
  });

describe('portal way in of a trial lesson', () => {
  it('a trial with the trial switch on and the academy switch off goes to our classroom', () => {
    expect(wayIn(row('trial'), ctx(true, false))).toBe('classroom');
  });

  it('a trial with the trial switch off and the academy switch on keeps its fixed link', () => {
    expect(wayIn(row('trial'), ctx(false, true))).toBe('external');
  });

  it('a non-trial lesson or one with no rule ignores the trial switch', () => {
    expect(wayIn(row('8'), ctx(true, false))).toBe('external');
    expect(wayIn(row(null), ctx(true, false))).toBe('external');
    expect(wayIn(row('8'), ctx(false, true))).toBe('classroom');
  });

  it("the teacher's own mode wins over both switches", () => {
    expect(wayIn(row('trial', 'static'), ctx(true, true))).toBe('external');
    expect(wayIn(row('trial', 'platform'), ctx(false, false))).toBe('classroom');
  });
});
