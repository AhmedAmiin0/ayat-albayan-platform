import { courseChangeCheckSchema, courseChangeSchema } from '@ab/schedule';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { badRequest, errorCode } from '@/common/http/errors';
import { ADMIN, BODY, RULE_A, RULE_B, S1, SALES, setup, SUB } from '@/modules/teaching/booking/course-change/tests/course-change.fakes';

// REMAINING (review fix 2) and the change point's guards (review fix 4, 7) of CourseChange.

const check = (o: object = {}) => courseChangeCheckSchema.parse({ ...BODY, ...o });
const change = () => courseChangeSchema.parse(BODY);
const failed = (p: Promise<unknown>) => p.then(() => undefined, (e: unknown) => errorCode(e));
const lesson = (id: string, status: string) => ({ id, status, chargeable: true, makeup: false, instant: false });

describe('CourseChange — REMAINING counts every lesson of the course that stays', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-18T08:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('a counted lesson after the change point that does not move (a late excuse) still counts; moved ones do not', async () => {
    const { service, lessons } = setup();
    // l9 is open and moves; x1 (excused, chargeable) is after the change point and stays.
    lessons.ofCourse.mockResolvedValue([lesson('c1', 'completed'), lesson('l9', 'scheduled'), lesson('x1', 'excused')]);
    expect((await service.check(check(), SALES)).remaining).toBe(6);
    expect(lessons.ofCourse).toHaveBeenCalledWith({ ruleIds: ['ra', 'rb'], studentId: SUB.student_id });
  });

  it('lessons used before the platform (owner 2026-10-28) are not booked again', async () => {
    const { service, lessons, queries } = setup();
    queries.subscription.mockResolvedValue({ ...SUB, lessons_used_before: 1 });
    lessons.ofCourse.mockResolvedValue([lesson('c1', 'completed'), lesson('l9', 'scheduled'), lesson('x1', 'excused')]);
    expect((await service.check(check(), SALES)).remaining).toBe(5);
  });

  it('the old rules’ occurrences before the change point not generated yet are counted', async () => {
    const { service, lessons } = setup();
    // Nothing generated: Mon 19 + Wed 21 Oct will still be generated (both rules end Sat 24).
    lessons.held.mockResolvedValue(new Set());
    expect((await service.check(check(), SALES)).remaining).toBe(6);
    // An open-ended rule counts up to the day before the change point only.
    const open = setup({ rules: [{ ...RULE_A, ends_on: null }] });
    open.lessons.held.mockResolvedValue(new Set());
    expect((await open.service.check(check({ byday: [0, 2] }), SALES)).remaining).toBe(7);
  });
});

describe('CourseChange — where a change may start', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-18T08:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('400 starts_before_subscription: before its start once a lesson counted (StartBack)', async () => {
    const { service, queries, start, writer } = setup();
    queries.subscription.mockResolvedValue({ ...SUB, starts_on: '2026-11-01' });
    start.back.mockRejectedValue(badRequest('starts_before_subscription'));
    expect(await failed(service.check(check(), SALES))).toBe('starts_before_subscription');
    const sub11 = expect.objectContaining({ starts_on: '2026-11-01' });
    expect(start.back).toHaveBeenCalledWith(sub11, BODY.startsOn);
    expect(await failed(service.change(change(), SALES))).toBe('starts_before_subscription');
    expect(start.recorded).not.toHaveBeenCalled();
    expect(writer.apply).not.toHaveBeenCalled();
  });

  it('before its start, nothing counted: change_course moves it to the first new lesson', async () => {
    const { service, queries, start, writer } = setup();
    queries.subscription.mockResolvedValue({ ...SUB, starts_on: '2026-11-01' });
    const startsBack = { from: '2026-11-01', to: BODY.startsOn };
    start.back.mockResolvedValue({ startsBack });
    await service.change(change(), SALES);
    const [write] = writer.apply.mock.calls[0] ?? [];
    const row = { subscription_id: SUB.id, ...startsBack, tz: 'Asia/Riyadh' };
    expect(write?.payload).toMatchObject({ starts_back: row });
    const done = { subscriptionId: SUB.id, studentId: S1, actorId: SALES.user.id };
    expect(start.recorded).toHaveBeenCalledWith(done);
    const [written] = writer.apply.mock.invocationCallOrder;
    expect(start.recorded.mock.invocationCallOrder[0]).toBeGreaterThan(written ?? 0);
  });

  it('change_course refuses after the move: no follow-up of a start that never moved', async () => {
    const { service, queries, start, writer } = setup();
    queries.subscription.mockResolvedValue({ ...SUB, starts_on: '2026-11-01' });
    start.back.mockResolvedValue({ startsBack: { from: '2026-11-01', to: BODY.startsOn } });
    writer.apply.mockRejectedValue(new Error('course_changed'));
    await expect(service.change(change(), SALES)).rejects.toThrow('course_changed');
    expect(start.recorded).not.toHaveBeenCalled();
  });

  it('nothing to move: no starts_back, no follow-up', async () => {
    const { service, start, writer } = setup();
    await service.change(change(), SALES);
    expect(writer.apply.mock.calls[0]?.[0].payload).not.toHaveProperty('starts_back');
    expect(start.recorded).not.toHaveBeenCalled();
  });

  it('before the course’s first rule starts (a renewal booked ahead): the whole course, nothing projected', async () => {
    const ahead = { starts_on: '2026-11-02' };
    const rules = [{ ...RULE_A, ...ahead }, { ...RULE_B, ...ahead }];
    const { service, lessons } = setup({ rules });
    lessons.held.mockResolvedValue(new Set());
    const result = { conflicts: [], remaining: 8, endsOn: '2026-11-17' };
    expect(await service.check(check(), SALES)).toEqual(result);
  });

  it('409 course_exists: the new days overlap another weekly course of the student', async () => {
    const { service, queries } = setup();
    queries.others.mockResolvedValue([{ starts_on: '2026-11-12', ends_on: '2026-12-10', package: '8', subscription_id: 'other' }]);
    expect(await failed(service.check(check(), SALES))).toBe('course_exists');
    queries.others.mockResolvedValue([{ starts_on: '2026-11-18', ends_on: '2026-12-10', package: '8', subscription_id: 'other' }]);
    expect((await service.check(check(), SALES)).endsOn).toBe('2026-11-17');
    // The course's own rules (course_rules_of, also unlinked ones) are never «another course».
    expect(queries.others).toHaveBeenCalledWith(SUB, expect.arrayContaining([expect.any(String)]));
  });

  it('400 no_change: the same weekdays and times as now', async () => {
    const { service } = setup({ rules: [{ ...RULE_A, byday: [0] }, { ...RULE_B, byday: [2], start_time_local: '19:30:00' }] });
    expect(await failed(service.check(check(), SALES))).toBe('no_change');
  });
});

describe('CourseChange — a course booked ahead may start today', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-17T08:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  const early = () => {
    const ahead = { starts_on: '2026-12-21', ends_on: '2027-01-14' };
    const ctx = setup({ rules: [{ ...RULE_A, ...ahead }, { ...RULE_B, ...ahead }] });
    const sub = { ...SUB, package: '12', lessons_total: 12, starts_on: '2026-12-01' };
    ctx.queries.subscription.mockResolvedValue(sub);
    const body = check({
      byday: [0, 2, 4],
      startTimeLocal: '19:00',
      dayTimes: [{ weekday: 0, startTimeLocal: '13:00' }, { weekday: 2, startTimeLocal: '13:00' }],
      startsOn: '2026-12-17',
      startsAt: '2026-12-17T16:00:00.000Z',
    });
    return { ...ctx, body };
  };
  const other = (endsOn: string) =>
    ({ starts_on: '2026-11-19', ends_on: endsOn, package: '8', subscription_id: 'other' });

  it('rules from Mon 21 Dec, the admin starts the 12 lessons on Thu 17 Dec 19:00', async () => {
    const { service, body } = early();
    const result = { conflicts: [], remaining: 12, endsOn: '2027-01-12' };
    expect(await service.check(body, ADMIN)).toEqual(result);
  });

  it('409 course_exists: another package runs on a day before the first booked one', async () => {
    const { service, queries, body } = early();
    queries.others.mockResolvedValue([other('2026-12-18')]);
    expect(await failed(service.check(body, ADMIN))).toBe('course_exists');
    queries.others.mockResolvedValue([other('2026-12-16')]);
    expect((await service.check(body, ADMIN)).endsOn).toBe('2027-01-12');
  });
});
