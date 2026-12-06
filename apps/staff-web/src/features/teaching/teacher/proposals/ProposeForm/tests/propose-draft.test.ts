import { describe, expect, it } from 'vitest';
import {
  draftIssues,
  proposalBody,
} from '@/features/teaching/teacher/proposals/ProposeForm/propose-draft';

const CAIRO = 'Africa/Cairo';

describe('draftIssues', () => {
  it('asks for a date under the date field', () => {
    expect(draftIssues({ date: '', time: '18:30', note: '' })).toEqual([
      { path: 'date', message: 'date_required', code: 'invalid_type' },
    ]);
  });

  it('finds nothing once a date is picked', () => {
    expect(draftIssues({ date: '2026-10-06', time: '18:30', note: '' })).toEqual([]);
  });
});

describe('proposalBody', () => {
  it("makes the instant of the teacher's wall time and keeps a typed note", () => {
    expect(proposalBody({ date: '2026-10-06', time: '18:30', note: ' late ' }, CAIRO)).toEqual({
      startsAt: '2026-10-06T15:30:00.000Z',
      note: ' late ',
    });
  });

  it('leaves a blank note out', () => {
    expect(proposalBody({ date: '2026-10-06', time: '18:30', note: '  ' }, CAIRO)).toEqual({
      startsAt: '2026-10-06T15:30:00.000Z',
    });
  });
});
