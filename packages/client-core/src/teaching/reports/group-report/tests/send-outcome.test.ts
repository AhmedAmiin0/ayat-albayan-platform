import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { isOvertaken, readsAgain, sendPhase } from '../send-outcome';

const refused = (status: number, code?: string) => new ApiError(status, code ? { code } : null);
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

  it('a refused send failed; one of a lesson called off has nothing to be sent again', () => {
    const failed = (error: unknown, locked = false) =>
      sendPhase({ isPending: false, error }, locked).failed;
    expect(failed(LOST)).toBe(true);
    expect(failed(refused(409, 'version_conflict'))).toBe(true);
    expect(failed(LOST, true)).toBe(false);
    expect(failed(refused(409, 'lesson_cancelled'))).toBe(false);
  });
});

describe('readsAgain: the server may have another copy than the page', () => {
  it.each([
    ['the report was changed elsewhere', refused(409, 'version_conflict'), true],
    ['the lesson was called off', refused(409, 'lesson_cancelled'), true],
    ['the answer was lost', LOST, true],
    ['a gateway answered for the server', refused(502), true],
    ['an answer is missing', refused(400, 'missing_grades'), false],
    ['too many requests', refused(429, 'too_many_requests'), false],
  ])('%s', (_why, error, reads) => {
    expect(readsAgain(error)).toBe(reads);
  });
});

describe('isOvertaken: the open form takes the copy of the server', () => {
  const draft = { status: 'draft', version: 0 } as const;
  const sent = (version: number) => ({ status: 'submitted', version }) as const;

  it('a draft the server has as sent', () => {
    expect(isOvertaken({ own: draft, server: sent(1), refused: false })).toBe(true);
    expect(isOvertaken({ own: draft, server: draft, refused: true })).toBe(false);
  });

  it('a correction only after its send was refused: a typed one is never taken away', () => {
    expect(isOvertaken({ own: sent(1), server: sent(2), refused: false })).toBe(false);
    expect(isOvertaken({ own: sent(1), server: sent(2), refused: true })).toBe(true);
    expect(isOvertaken({ own: sent(2), server: sent(1), refused: true })).toBe(false);
  });
});
