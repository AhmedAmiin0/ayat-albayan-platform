import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDS } from '@/modules/teaching/booking/booking.fakes';
import { NOW, query, setup, span, timeOn } from './weekly-slots.fakes';

const COURSE = 'c1000000-0000-4000-8000-00000000000c';
/** Sun 25 Oct 17:00–17:45 Riyadh. */
const TEACHER_LESSON = { id: 'lt', ...span('2026-10-25T14:00:00Z', '2026-10-25T14:45:00Z') };
const on = (date: string, ...kinds: string[]) => [{ date, kinds }];

describe('WeeklySlotsService: the dates a time clashes on, and why', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(NOW), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('a teacher lesson, a student lesson and time off each mark their date', async () => {
    const { service, availability, busy } = setup();
    availability.listBusyLessons.mockResolvedValue([TEACHER_LESSON]);
    const student = span('2026-10-25T16:00:00Z', '2026-10-25T16:45:00Z'); // 19:00
    busy.studentLessons.mockResolvedValue([{ id: 'ls', ...student, student_id: IDS.s1 }]);
    const off = { starts_at: '2026-11-01T17:00:00Z', ends_at: '2026-11-01T18:00:00Z' }; // 20:00
    availability.listTimeOff.mockResolvedValue([off]);
    const res = await service.weekly(query({ studentIds: IDS.s1 }));
    expect(timeOn(res, 0, '17:00')?.busy).toEqual(on('2026-10-25', 'teacher_busy'));
    expect(timeOn(res, 0, '17:30')?.busy).toEqual(on('2026-10-25', 'teacher_busy'));
    expect(timeOn(res, 0, '19:00')?.busy).toEqual(on('2026-10-25', 'student_busy'));
    expect(timeOn(res, 0, '20:00')?.busy).toEqual(on('2026-11-01', 'time_off'));
    expect(timeOn(res, 0, '21:00')?.busy).toEqual([]);
    expect(busy.studentLessons).toHaveBeenCalledWith([IDS.s1], expect.anything());
  });

  it('a date outside the hours and busy lists both kinds', async () => {
    const { service, availability } = setup();
    const early = { id: 'le', ...span('2026-11-01T13:00:00Z', '2026-11-01T13:45:00Z') }; // 16:00
    availability.listBusyLessons.mockResolvedValue([early]);
    const res = await service.weekly(query());
    const both = on('2026-11-01', 'outside_availability', 'teacher_busy');
    expect(timeOn(res, 0, '16:00')?.busy).toEqual(both);
  });

  it('a lesson the rules will still generate past the horizon blocks too', async () => {
    const { service, projection } = setup();
    const later = { id: 'p1', ...span('2026-11-01T15:00:00Z', '2026-11-01T15:45:00Z') }; // 18:00
    projection.busy.mockResolvedValue({ teacher: [later], students: [] });
    const res = await service.weekly(query({ weeks: 6 }));
    expect(timeOn(res, 0, '18:00')?.busy).toEqual(on('2026-11-01', 'teacher_busy'));
  });

  it('excludeCourse: its student’s course lessons and rules block nothing, hers or the teacher’s', async () => {
    const { service, availability, busy, projection } = setup();
    availability.listBusyLessons.mockResolvedValue([TEACHER_LESSON]);
    busy.studentLessons.mockResolvedValue([{ ...TEACHER_LESSON, student_id: IDS.s1 }]);
    busy.courseLessons.mockResolvedValue({ ruleIds: ['r1'], lessonIds: ['lt'] });
    const moving = { studentIds: IDS.s1, excludeCourse: COURSE, weeks: 6 };
    const res = await service.weekly(query(moving));
    expect(timeOn(res, 0, '17:00')?.busy).toEqual([]);
    const range = { from: new Date('2026-10-24T21:00:00Z'), to: new Date('2026-12-05T21:45:00Z') };
    const course = { subscriptionId: COURSE, studentIds: [IDS.s1], span: range };
    expect(busy.courseLessons).toHaveBeenCalledWith(course);
    const who = { teacherId: IDS.teacher, studentIds: [IDS.s1], span: range };
    const rest = { excludeRuleIds: ['r1'], seatsOnly: false };
    expect(projection.busy).toHaveBeenCalledWith({ ...who, ...rest });
  });

  it('one context load: from midnight of `from` to the end of the last start', async () => {
    const { service, availability } = setup();
    await service.weekly(query());
    expect(availability.bookableSlots).toHaveBeenCalledTimes(1);
    expect(availability.listBusyLessons).toHaveBeenCalledTimes(1);
    const range = { from: new Date('2026-10-24T21:00:00Z'), to: new Date('2026-11-07T21:45:00Z') };
    expect(availability.listBusyLessons).toHaveBeenCalledWith(IDS.teacher, range);
  });
});
