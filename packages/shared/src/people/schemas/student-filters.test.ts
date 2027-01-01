import { describe, expect, it } from 'vitest';
import { parseStatusList, STUDENT_FILTER_KEYS, studentListFiltersSchema } from './student-filters';

const T = '11111111-1111-4111-8111-111111111111';

describe('studentListFiltersSchema (R-STU-01)', () => {
  it('parses every filter from query-string values', () => {
    const r = studentListFiltersSchema.parse({
      status: 'trial,active',
      teacher: T,
      program: 'quran',
      package: 'low',
      weekly: 'no',
      tz: 'Africa/Cairo',
      woman: 'needed',
    });
    expect(r).toEqual({
      ...{ status: ['trial', 'active'], teacher: T, program: 'quran', package: 'low' },
      ...{ weekly: 'no', tz: 'Africa/Cairo', woman: 'needed' },
    });
  });

  it('blank values mean "not filtered"', () => {
    const blanks = Object.fromEntries(STUDENT_FILTER_KEYS.map((key) => [key, '']));
    expect(studentListFiltersSchema.parse(blanks)).toEqual({});
  });

  it('names every filter once, so each page counts and clears them all', () => {
    expect([...STUDENT_FILTER_KEYS]).toEqual(Object.keys(studentListFiltersSchema.shape));
  });

  it('asks for the girls who need a woman teacher with one word (R-OPEN-02)', () => {
    expect(studentListFiltersSchema.safeParse({ woman: 'yes' }).success).toBe(false);
  });

  it('accepts teacher=none (بدون معلم) and rejects junk', () => {
    expect(studentListFiltersSchema.parse({ teacher: 'none' }).teacher).toBe('none');
    expect(studentListFiltersSchema.safeParse({ teacher: 'abc' }).success).toBe(false);
    expect(studentListFiltersSchema.safeParse({ package: 'free' }).success).toBe(false);
    expect(studentListFiltersSchema.safeParse({ weekly: 'maybe' }).success).toBe(false);
  });
});

describe('parseStatusList', () => {
  it('keeps known statuses in enum order, once each; drops unknown', () => {
    expect(parseStatusList('churned, trial,x,trial')).toEqual(['trial', 'churned']);
    expect(parseStatusList(['paused'])).toEqual(['paused']);
  });

  it('nothing known → undefined', () => {
    expect(parseStatusList('x')).toBeUndefined();
    expect(parseStatusList(3)).toBeUndefined();
  });
});
