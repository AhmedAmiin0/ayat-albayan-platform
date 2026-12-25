import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { dayTimesSchema, refineDayTimes } from './day-times';

type Body = Parameters<typeof refineDayTimes>[0];

const problems = (body: Body): string[] => {
  const parsed = z.custom<Body>().superRefine(refineDayTimes).safeParse(body);
  return (parsed.error?.issues ?? []).map((i) => `${i.path.join('.')}:${i.message}`);
};
const base = { package: '8', byday: [0, 2] };

// The whole booking body goes through the same rules in @ab/shared.
describe('refineDayTimes', () => {
  it('a package day may have its own time; none is what old clients send', () => {
    expect(problems({ ...base, dayTimes: [{ weekday: 2 }] })).toEqual([]);
    expect(problems(base)).toEqual([]);
    expect(problems({ package: 'trial', byday: [2], dayTimes: [] })).toEqual([]);
  });

  it('refuses a day that is not picked, even beside one that is', () => {
    const dayTimes = [{ weekday: 2 }, { weekday: 3 }];
    expect(problems({ ...base, dayTimes })).toEqual(['dayTimes:day_not_in_byday']);
  });

  it('refuses the same day twice', () => {
    const dayTimes = [{ weekday: 2 }, { weekday: 2 }];
    expect(problems({ ...base, dayTimes })).toEqual(['dayTimes:duplicate_day']);
  });

  it('a trial and a makeup are one lesson at one time', () => {
    const only = ['dayTimes:package_only'];
    const dayTimes = [{ weekday: 2 }];
    expect(problems({ ...base, package: 'trial', dayTimes })).toEqual(only);
    expect(problems({ ...base, kind: 'makeup', dayTimes })).toEqual(only);
  });
});

describe('dayTimesSchema', () => {
  const at = (weekday: number, startTimeLocal = '19:30') => ({ weekday, startTimeLocal });
  const accepts = (value: unknown): boolean => dayTimesSchema.safeParse(value).success;

  it('takes Sunday (0) to Saturday (6) with a time of day, or nothing', () => {
    expect([at(0), at(6), at(-1), at(7)].map((day) => accepts([day]))).toEqual([
      true,
      true,
      false,
      false,
    ]);
    expect(accepts([at(2, '7:30pm')])).toBe(false);
    expect(accepts(undefined)).toBe(true);
  });

  it('has at most seven days', () => {
    expect(accepts(Array.from({ length: 7 }, (_, i) => at(i)))).toBe(true);
    expect(accepts(Array.from({ length: 8 }, (_, i) => at(i % 7)))).toBe(false);
  });
});
