import { describe, expect, it } from 'vitest';
import { scheduleRow } from '@/modules/sales/sales/academy/sales-academy.fakes';
import { toScheduleLesson } from '@/modules/sales/sales/schedule/sales-schedule.mapper';

const switches = (trial: boolean, auto: boolean) => ({
  meeting_link_auto: auto,
  trial_lessons_platform: trial,
});
const row = (pkg: string | null, meeting_mode: string | null = null) =>
  scheduleRow({
    teacher: { id: 'tc1', display_name_ar: 'أبرار', display_name_en: null, meeting_mode },
    rule: pkg === null ? null : { package: pkg },
  });
const platform = (r: ReturnType<typeof row>, trial: boolean, auto: boolean) =>
  toScheduleLesson(r, switches(trial, auto)).platform_classroom;

describe('sales schedule: platform_classroom of a trial lesson', () => {
  it('a trial with the trial switch on and the academy switch off is in our classroom', () => {
    expect(platform(row('trial'), true, false)).toBe(true);
  });

  it('a trial with the trial switch off and the academy switch on is on its link', () => {
    expect(platform(row('trial'), false, true)).toBe(false);
  });

  it('a non-trial lesson or one with no rule ignores the trial switch', () => {
    expect(platform(row('8'), true, false)).toBe(false);
    expect(platform(row(null), true, false)).toBe(false);
    expect(platform(row('8'), false, true)).toBe(true);
  });

  it("the teacher's own mode wins over both switches", () => {
    expect(platform(row('trial', 'static'), true, true)).toBe(false);
    expect(platform(row('trial', 'platform'), false, false)).toBe(true);
  });
});
