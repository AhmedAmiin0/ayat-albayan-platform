import { describe, expect, it } from 'vitest';
import { decideBy, groupPlan, groupTimesSchema } from '..';
import { ruleOccurrences } from '../../../engine';

const SUN = 0;
const TUE = 2;
const THU = 4;
const FRI = 5;
const at = (weekday: number, startTimeLocal: string) => ({ weekday, startTimeLocal });
const base = { startsOn: '2027-01-03', meetings: 4, durationMin: 60, tz: 'Asia/Riyadh' };

describe('groupPlan: the fixed number of lessons of a group', () => {
  it('two days with their own times: one rule for each time, each ends on its last lesson', () => {
    const plan = groupPlan({ ...base, meetings: 3, times: [at(SUN, '17:00'), at(TUE, '19:30')] });
    expect(plan.lessons.map((l) => l.starts_at.toISOString())).toStrictEqual([
      '2027-01-03T14:00:00.000Z',
      '2027-01-05T16:30:00.000Z',
      '2027-01-10T14:00:00.000Z',
    ]);
    const shared = { duration_min: 60, tz: 'Asia/Riyadh', starts_on: '2027-01-03' };
    expect(plan.rules).toStrictEqual([
      { ...shared, byday: [SUN], start_time_local: '17:00', ends_on: '2027-01-10' },
      { ...shared, byday: [TUE], start_time_local: '19:30', ends_on: '2027-01-05' },
    ]);
  });

  it('days that share a time are one rule', () => {
    const plan = groupPlan({ ...base, times: [at(TUE, '17:00'), at(SUN, '17:00')] });
    expect(plan.rules.map((r) => [r.byday, r.ends_on])).toStrictEqual([[[SUN, TUE], '2027-01-12']]);
    expect(plan.lessons).toHaveLength(4);
  });

  it('a lesson ends after its length', () => {
    const [lesson] = groupPlan({ ...base, durationMin: 45, times: [at(SUN, '17:00')] }).lessons;
    expect(lesson?.ends_at.toISOString()).toBe('2027-01-03T14:45:00.000Z');
  });

  it('one single lesson: the day that never comes gets no rule', () => {
    const times = [at(FRI, '10:00'), at(SUN, '17:00')];
    const plan = groupPlan({ ...base, meetings: 1, times });
    expect(plan.lessons).toHaveLength(1);
    expect(plan.rules.map((r) => r.byday)).toStrictEqual([[SUN]]);
  });

  it('starts on the first of its days, not on another weekday', () => {
    const plan = groupPlan({ ...base, meetings: 1, times: [at(TUE, '17:00')] });
    expect(plan.lessons[0]?.starts_at.toISOString()).toBe('2027-01-05T14:00:00.000Z');
  });

  it('no day picked: nothing to write', () => {
    expect(groupPlan({ ...base, times: [] })).toStrictEqual({
      rules: [],
      lessons: [],
      refusals: [],
    });
  });

  it('keeps its hour on the wall when the clocks change (Cairo, April 2027)', () => {
    const cairo = { startsOn: '2027-04-25', meetings: 2, tz: 'Africa/Cairo', durationMin: 30 };
    const plan = groupPlan({ ...cairo, times: [at(SUN, '17:00')] });
    expect(plan.lessons.map((l) => l.starts_at.toISOString())).toStrictEqual([
      '2027-04-25T15:00:00.000Z',
      '2027-05-02T14:00:00.000Z',
    ]);
  });
});

describe('groupPlan and an hour the clock jumps over (Cairo, Friday 30 April 2027, 00:30)', () => {
  it('has the lesson at the same instant as the rule that will be written', () => {
    const cairo = { startsOn: '2027-04-23', meetings: 3, tz: 'Africa/Cairo', durationMin: 30 };
    const plan = groupPlan({ ...cairo, times: [at(FRI, '00:30')] });
    const window = { from: new Date('2027-04-01T00:00:00Z'), to: new Date('2027-06-01T00:00:00Z') };
    expect(plan.lessons).toHaveLength(3);
    expect(plan.rules.flatMap((rule) => ruleOccurrences(rule, window))).toStrictEqual(plan.lessons);
  });
});

describe('groupPlan: no lesson begins before the one before it has ended', () => {
  const refusalsOf = (durationMin: number, startsOn: string) => {
    const times = [at(THU, '23:30'), at(FRI, '01:00')];
    const cairo = { tz: 'Africa/Cairo', meetings: 2 };
    return groupPlan({ ...cairo, times, durationMin, startsOn }).refusals;
  };

  it('two days apart by the clock meet in the night it jumps (Cairo, 29 April 2027)', () => {
    expect(refusalsOf(60, '2027-04-22')).toStrictEqual([]);
    expect(refusalsOf(60, '2027-04-29')).toStrictEqual(['day_times_overlap']);
  });

  it('back to back is no refusal, one minute more is', () => {
    expect(refusalsOf(30, '2027-04-29')).toStrictEqual([]);
    expect(refusalsOf(90, '2027-04-22')).toStrictEqual([]);
    expect(refusalsOf(91, '2027-04-22')).toStrictEqual(['day_times_overlap']);
  });

  it('a pair late in the course is found too, and the plan is still shown whole', () => {
    const times = [at(THU, '23:30'), at(FRI, '01:00')];
    const plan = groupPlan({
      ...base,
      tz: 'Africa/Cairo',
      startsOn: '2027-04-15',
      meetings: 6,
      times,
    });
    expect(plan.refusals).toStrictEqual(['day_times_overlap']);
    expect(plan.lessons).toHaveLength(6);
    expect(plan.rules).toHaveLength(2);
  });
});

describe('groupTimesSchema: the days and times a group is saved with', () => {
  it('takes one time for each day', () => {
    const times = [at(SUN, '17:00'), at(TUE, '19:30')];
    expect(groupTimesSchema.parse(times)).toStrictEqual(times);
  });

  it.each([
    ['no day', []],
    ['no such day', [at(7, '17:00')]],
    ['a time in words', [at(SUN, 'مساء')]],
  ])('refuses %s', (_, times) => {
    expect(groupTimesSchema.safeParse(times).success).toBe(false);
  });
});

describe('groupTimesSchema: a day twice', () => {
  it('is refused with the same word as in a booking', () => {
    const twice = groupTimesSchema.safeParse([at(SUN, '17:00'), at(SUN, '19:00')]);
    expect(twice.error?.issues.map((issue) => issue.message)).toStrictEqual(['duplicate_day']);
  });
});

describe('decideBy: when the office decides about a group that is not full enough', () => {
  it('so many hours before the first lesson', () => {
    expect(decideBy(new Date('2027-01-03T14:00:00Z'), 48).toISOString()).toBe(
      '2027-01-01T14:00:00.000Z',
    );
  });
});
