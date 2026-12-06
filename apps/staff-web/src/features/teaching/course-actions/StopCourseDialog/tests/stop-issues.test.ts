import { describe, expect, it } from 'vitest';
import { stopIssues } from '@/features/teaching/course-actions/StopCourseDialog/stop-issues';

const OK = { money: null, reason: false, blocked: false };

describe('stopIssues', () => {
  it('none when the stop may run', () => {
    expect(stopIssues(OK)).toEqual([]);
  });

  it('a short reason under the reason field', () => {
    expect(stopIssues({ ...OK, reason: true, blocked: true })).toEqual([
      { path: 'reason', message: 'reason_required' },
    ]);
  });

  it('a money problem on the form line, beside a short reason', () => {
    expect(stopIssues({ money: 'amount_required', reason: true, blocked: true })).toEqual([
      { path: 'reason', message: 'reason_required' },
      { path: '', message: 'amount_required' },
    ]);
  });

  it('blocked with nothing to name (no preview yet) still refuses, on the form line', () => {
    expect(stopIssues({ ...OK, blocked: true })).toEqual([{ path: '', message: 'generic' }]);
  });
});
