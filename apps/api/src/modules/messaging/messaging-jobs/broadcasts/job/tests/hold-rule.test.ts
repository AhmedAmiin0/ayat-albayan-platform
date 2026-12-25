import { describe, expect, it } from 'vitest';
import { holdReasonOf } from '@/modules/messaging/messaging-jobs/broadcasts/job/hold-rule';

const facts = (finished_rows: number, failed_rows: number, codes: string[] = []) => ({
  finished_rows,
  failed_rows,
  codes,
});

describe('the hold rule (rule 10)', () => {
  it('fewer than 20 finished rows never hold for the fail rate', () => {
    expect(holdReasonOf({ hold: facts(19, 19) })).toBeNull();
  });

  it('4 failed of 50 go on; 5 of 50 hold', () => {
    expect(holdReasonOf({ hold: facts(50, 4) })).toBeNull();
    expect(holdReasonOf({ hold: facts(50, 5) })).toBe('fail_rate');
  });

  it('2 of 20 is 10 %: held', () => {
    expect(holdReasonOf({ hold: facts(20, 2) })).toBe('fail_rate');
  });

  it.each([
    ['131048', 'spam_limit'],
    ['131042', 'no_balance'],
    ['190', 'token'],
    ['132015', 'template_paused'],
  ])('Meta code %s holds at once as %s', (code, reason) => {
    expect(holdReasonOf({ hold: facts(1, 1, [code]) })).toBe(reason);
  });

  it('a missing or disabled sender holds as sender_gone', () => {
    expect(holdReasonOf({ sender_gone: true })).toBe('sender_gone');
  });

  it('no facts, no hold', () => {
    expect(holdReasonOf({})).toBeNull();
  });
});
