import { describe, expect, it } from 'vitest';
import {
  backoff,
  canRetryCode,
  isRetryableWaError,
  isWaAuthError,
  isWaAuthFailure,
  MAX_SEND_ATTEMPTS,
  retryAt,
  SESSION_WINDOW_MS,
  sessionWindowOpen,
  waIdToE164,
} from './wa';

describe('waIdToE164 (R-LEAD-01, rule 7)', () => {
  it.each([
    ['966598917071', '+966598917071'],
    ['201001234567', '+201001234567'],
    ['971501234567', '+971501234567'],
    ['447700900123', '+447700900123'],
    ['+966598917071', '+966598917071'],
  ])('%s → %s', (waId, e164) => {
    expect(waIdToE164(waId)).toBe(e164);
  });

  it.each(['', 'abc', '966', '96659891707', '2010012345'])('%j → null', (waId) => {
    expect(waIdToE164(waId)).toBeNull();
  });
});

describe('sessionWindowOpen (24 h customer-service window)', () => {
  const now = new Date('2026-10-02T12:00:00Z');

  it.each([
    ['1 minute ago', '2026-10-02T11:59:00Z', true],
    ['23:59 ago', '2026-10-01T12:01:00Z', true],
    ['exactly 24 h ago', '2026-10-01T12:00:00Z', false],
    ['25 h ago', '2026-10-01T11:00:00Z', false],
  ])('%s → %s', (_name, at, open) => {
    expect(sessionWindowOpen(at, now)).toBe(open);
    expect(sessionWindowOpen(new Date(at), now)).toBe(open);
  });

  it('no inbound message yet, or garbage → closed', () => {
    expect(sessionWindowOpen(null, now)).toBe(false);
    expect(sessionWindowOpen(undefined, now)).toBe(false);
    expect(sessionWindowOpen('not a date', now)).toBe(false);
    expect(SESSION_WINDOW_MS).toBe(86_400_000);
  });
});

describe('backoff and retry (R-MSG-02, rule 8)', () => {
  it.each([
    [1, 60_000],
    [2, 300_000],
    [3, 1_500_000],
    [4, 3_600_000],
    [10, 3_600_000],
    [0, 60_000],
    [-3, 60_000],
  ])('after %i failed tries wait %i ms', (attempt, ms) => {
    expect(backoff(attempt)).toBe(ms);
  });

  it('six tries per message: 1 + 5 + 25 + 60 + 60 min of backoff outlast a Meta outage', () => {
    expect(MAX_SEND_ATTEMPTS).toBe(6);
    const waited = [1, 2, 3, 4, 5].reduce((sum, attempt) => sum + backoff(attempt), 0);
    expect(waited).toBe(151 * 60_000);
  });

  it('retryAt: after the backoff while tries are left, never at or after the expiry', () => {
    const now = new Date('2026-12-14T05:00:00Z');
    const until = '2026-12-14T06:00:00+00:00';
    expect(retryAt({ attempts: 3, now, until })).toBe('2026-12-14T05:25:00.000Z');
    expect(retryAt({ attempts: 4, now, until })).toBeNull();
    expect(retryAt({ attempts: 4, now, until: null })).toBe('2026-12-14T06:00:00.000Z');
    expect(retryAt({ attempts: MAX_SEND_ATTEMPTS, now })).toBeNull();
  });

  it.each([
    [null, true],
    [undefined, true],
    [130429, true],
    [131000, true],
    [131016, true],
    [133004, true],
    [132001, false],
    [132000, false],
    [131047, false],
    [131026, false],
    [100, false],
  ])('Meta error %j retryable → %s', (code, retry) => {
    expect(isRetryableWaError(code)).toBe(retry);
  });
});

describe('token / permission errors and the admin retry button', () => {
  it.each([
    [190, true],
    [10, true],
    [200, true],
    [131026, false],
    [null, false],
  ])('Meta error %j is an auth error → %s', (code, auth) => {
    expect(isWaAuthError(code)).toBe(auth);
  });

  it.each([
    [{ code: 190, status: 401 }, true],
    [{ code: 401, status: 401 }, false],
    [{ code: null, status: 401 }, false],
    [{ code: null, status: 403 }, false],
    [{ code: 401, status: 401, credential: 'kapso' }, true],
    [{ code: 131026, status: 400 }, false],
    [{ code: null, status: 500 }, false],
    [{ code: null, status: 403, credential: 'kapso' }, true],
    [null, false],
  ])('auth failure %j → %s (code or driver tag only, never a bare 401)', (info, auth) => {
    expect(isWaAuthFailure(info)).toBe(auth);
  });

  it.each([
    ['131026', false],
    ['131047', false],
    ['expired', false],
    ['stale', false],
    // Dropped by the job that wrote it (a stop, a closed window): a retry would go round it.
    ['dropped', false],
    ['handed_off', false],
    // The account is blocked until an admin fixes billing in Meta: a retry only fails again.
    ['131042', false],
    // This row can never go out as it is: the template is disabled for good.
    ['132016', false],
    ['131057', true],
    // The test allow-list: once the number is added, the same row goes out.
    ['131030', true],
    ['131049', true],
    ['132001', true],
    ['uncertain', true],
    ['network', true],
    [null, true],
  ])('«حاول مرة أخرى» for error %j → %s', (code, ok) => {
    expect(canRetryCode(code)).toBe(ok);
  });
});
