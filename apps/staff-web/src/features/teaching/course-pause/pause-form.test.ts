import { describe, expect, it } from 'vitest';
import { draftIssue, draftOn, draftProblem, startBody, untilIssue } from './pause-form';

const TODAY = '2026-10-28';

describe('pause-form', () => {
  it('starts today, open-ended, no reason', () => {
    expect(draftOn(TODAY)).toEqual({ from: TODAY, until: '', reason: '' });
    expect(draftProblem(draftOn(TODAY), TODAY)).toBeNull();
  });

  it('blocks a past or empty start and an end before the start', () => {
    expect(draftProblem({ from: '2026-10-27', until: '', reason: '' }, TODAY)).toBe('date_in_past');
    expect(draftProblem({ from: '', until: '', reason: '' }, TODAY)).toBe('date_in_past');
    expect(draftProblem({ from: '2026-11-05', until: '2026-11-01', reason: '' }, TODAY)).toBe(
      'invalid_range',
    );
    expect(draftProblem({ from: '2026-11-01', until: '2026-11-01', reason: '' }, TODAY)).toBeNull();
  });

  it('the body: until null when empty, the reason trimmed and only when typed', () => {
    expect(startBody({ from: TODAY, until: '', reason: '  ' })).toEqual({
      fromDate: TODAY,
      untilDate: null,
    });
    expect(startBody({ from: TODAY, until: '2026-11-10', reason: ' سفر ' })).toEqual({
      fromDate: TODAY,
      untilDate: '2026-11-10',
      reason: 'سفر',
    });
  });

  it('an end before the open pause starts is out of range; empty means until resumed', () => {
    expect(untilIssue('2026-11-01', '2026-11-05')).toEqual({ message: 'invalid_range' });
    expect(untilIssue('2026-11-05', '2026-11-05')).toBeUndefined();
    expect(untilIssue('', '2026-11-05')).toBeUndefined();
  });

  it('puts each problem under its own date, and nothing under the other one', () => {
    const past = { from: '2026-10-27', until: '', reason: '' };
    const backwards = { from: '2026-11-05', until: '2026-11-01', reason: '' };
    const at = (draft: typeof past, field: 'from' | 'until') =>
      draftIssue({ draft, today: TODAY, field });
    expect(at(past, 'from')).toEqual({ message: 'date_in_past' });
    expect(at(past, 'until')).toBeUndefined();
    expect(at(backwards, 'until')).toEqual({ message: 'invalid_range' });
    expect(at(backwards, 'from')).toBeUndefined();
    expect(at(draftOn(TODAY), 'from')).toBeUndefined();
  });
});
