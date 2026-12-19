import { describe, expect, it } from 'vitest';
import { CHANGE_VIEW, COURSE, SUN, WED } from './change-fixture';
import { changeAsk, changeFrame, planFrom } from './change-plan';

describe('change days on the course days picker', () => {
  it('keeps the course’s count and days a week; its first day’s time opens the picker', () => {
    expect(changeFrame(COURSE)).toEqual({
      tz: 'Asia/Riyadh',
      lessonsTotal: 8,
      perWeek: 2,
      usual: '17:00',
    });
    expect(changeFrame({ ...COURSE, days: [] }).usual).toBeNull();
  });

  it('reads the teacher’s weeks for this student, the course’s own lessons left out', () => {
    expect(changeAsk(CHANGE_VIEW)).toEqual({
      teacherId: COURSE.teacherId,
      durationMin: 45,
      studentIds: [CHANGE_VIEW.student.id],
      excludeCourse: COURSE.subscriptionId,
    });
  });

  it('starts from the course’s current days, each keeping its own time', () => {
    const prefilled = [
      { at: SUN, weekday: 0, startTimeLocal: '17:00' },
      { at: WED, weekday: 3, startTimeLocal: '19:30' },
    ];
    expect(planFrom(prefilled)).toEqual({ picks: [SUN, WED], prefilled });
    expect(planFrom([])).toEqual({ picks: [], prefilled: [] });
  });
});
