import { describe, expect, it } from 'vitest';
import { salesScheduleSearchSchema } from './schedule-search.schemas';

const TC = 'c2000000-0000-4000-8000-0000000000c2';
const parse = (s: Record<string, unknown>) => salesScheduleSearchSchema.parse(s);

describe('salesScheduleSearchSchema', () => {
  it('keeps a valid day, teacher id and status tab', () => {
    expect(parse({ date: '2026-10-12', teacherId: TC, tab: 'scheduled' })).toEqual({
      date: '2026-10-12',
      teacherId: TC,
      tab: 'scheduled',
    });
  });

  it('drops a malformed or impossible date and a non-uuid teacher', () => {
    expect(parse({ date: '12-10-2026', teacherId: 'tc1' })).toEqual({});
    expect(parse({ date: '2026-13-45' })).toEqual({});
    expect(parse({ date: 20261012 })).toEqual({});
  });

  it('drops an unknown tab and leaves all out of the URL', () => {
    expect(parse({ tab: 'completed' })).toEqual({});
    expect(parse({ tab: 'all' })).toEqual({});
  });

  it('keeps a period and drops an unknown one', () => {
    expect(parse({ period: 'month', date: '2026-10-12' })).toEqual({
      period: 'month',
      date: '2026-10-12',
    });
    expect(parse({ period: 'year' })).toEqual({});
  });
});
