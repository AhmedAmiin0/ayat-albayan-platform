import { describe, expect, it } from 'vitest';
import { CHANGE_VIEW, COURSE, SUN, WED } from './change-fixture';
import { changeAsk, changeFrame, planFrom } from './change-plan';

/** Before its first lesson (a course booked ahead): the whole course is left. */
const BEFORE = { picks: [], now: '2026-09-01T00:00:00.000Z' };
/** Sun 17:00 and Wed 19:30, 8 lessons from Sun 4 to Wed 28 Oct 2026, running on Sat 17 Oct. */
const MID = { ...COURSE, startsOn: '2026-10-04', endsOn: '2026-10-28', opensOn: '2026-10-17' };

describe('change days on the course days picker', () => {
  it('keeps the course’s days a week; its first day’s time opens the picker', () => {
    expect(changeFrame(COURSE, BEFORE)).toEqual({
      tz: 'Asia/Riyadh',
      lessonsTotal: 8,
      perWeek: 2,
      usual: '17:00',
    });
    expect(changeFrame({ ...COURSE, days: [] }, BEFORE).usual).toBeNull();
  });

  it('mid-course the picker spans the lessons left, not the full count', () => {
    const now = '2026-10-17T00:00:00.000Z';
    expect(changeFrame(MID, { picks: [], now }).lessonsTotal).toBe(4);
    expect(changeFrame(MID, { picks: ['2026-10-24T12:00:00.000Z'], now }).lessonsTotal).toBe(2);
  });

  it('reads the teacher’s weeks for this student, the course’s own lessons left out', () => {
    expect(changeAsk(CHANGE_VIEW)).toEqual({
      teacherId: COURSE.teacherId,
      durationMin: 45,
      studentIds: [CHANGE_VIEW.student.id],
      excludeCourse: COURSE.subscriptionId,
    });
  });

  it('a course of 40 minutes changes its days at 40, never at a length it is not', () => {
    const course = { ...CHANGE_VIEW.course, durationMin: 40 };
    expect(changeAsk({ ...CHANGE_VIEW, course }).durationMin).toBe(40);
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
