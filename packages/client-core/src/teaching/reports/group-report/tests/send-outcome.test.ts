import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { sendPhase } from '../send-outcome';

const refused = (status: number, code: string) => new ApiError(status, { code });
const LOST = new TypeError('Failed to fetch');

describe('sendPhase: what the row hears of a send', () => {
  it('answered: nothing is pending any more, also while the lists are still read again', () => {
    expect(sendPhase({ isPending: true, error: null }, false)).toEqual({
      pending: true,
      failed: false,
    });
    expect(sendPhase({ isPending: true, error: null }, true)).toEqual({
      pending: false,
      failed: false,
    });
  });

  it('a refused send failed; not one that sending again cannot mend', () => {
    const failed = (error: unknown, locked = false) =>
      sendPhase({ isPending: false, error }, locked).failed;
    expect(failed(LOST)).toBe(true);
    expect(failed(refused(400, 'missing_grades'))).toBe(true);
    expect(failed(LOST, true)).toBe(false);
    expect(failed(refused(409, 'version_conflict'))).toBe(false);
    expect(failed(refused(409, 'lesson_cancelled'))).toBe(false);
  });
});
