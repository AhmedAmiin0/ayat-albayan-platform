import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { sendPhase, sendRefused } from '../send-outcome';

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

describe('sendRefused: sending the same text again meets the same answer', () => {
  const ask = (error: unknown, locked = false) => sendRefused({ isPending: false, error }, locked);

  it.each([
    'lesson_cancelled',
    'version_conflict',
    'edit_window_closed',
    'form_version_mismatch',
    'link_expired',
    'link_not_found',
  ])('%s is final and does not ask to send again', (code) => {
    expect(ask(refused(409, code))).toBe(true);
    expect(sendPhase({ isPending: false, error: refused(409, code) }, false).failed).toBe(false);
  });

  it('a lost answer, a question left open, a read-only form and no error are not', () => {
    expect(ask(LOST)).toBe(false);
    expect(ask(refused(400, 'missing_grades'))).toBe(false);
    expect(ask(refused(409, 'version_conflict'), true)).toBe(false);
    expect(ask(null)).toBe(false);
  });
});
