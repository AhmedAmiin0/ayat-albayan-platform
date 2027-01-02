import { describe, expect, it } from 'vitest';
import { messageRow } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { RENEWAL_KEYS } from '@/modules/messaging/whatsapp/sender/automatic';
import { refusalOf, type RetryRow } from '@/modules/messaging/whatsapp/sender/retry-refusal';

const now = new Date('2026-12-16T15:29:24Z');
const at = (min: number) => new Date(now.getTime() + min * 60_000).toISOString();
const ctx = { automaticOn: true, now, viaCrm: false };
const failed = (over: Partial<RetryRow> = {}): RetryRow => ({
  ...messageRow({ status: 'failed', error_code: 'network', template_key: 'report_ready' }),
  lesson: null,
  lead: null,
  ...over,
});
const lesson = (minutes: number, status: 'scheduled' | 'cancelled_by_admin' = 'scheduled') => ({
  starts_at: at(minutes),
  status,
});

describe('refusalOf: why a staff retry cannot succeed', () => {
  it('a plain failed row may be retried', () => {
    expect(refusalOf(failed(), ctx)).toBeNull();
  });

  it.each([
    ['not failed', { status: 'sent' as const }],
    ['a calls-number row', { line: 'calls' as const }],
    ['handed to WhatsApp', { error_code: 'app_send_unconfirmed' }],
  ])('%s: not_retryable', (_, over) => {
    expect(refusalOf(failed(over), ctx)).toBe('not_retryable');
  });

  it('auto_off while automatic messages are still off; allowed once they are on', () => {
    const row = failed({ error_code: 'auto_off' });
    expect(refusalOf(row, { ...ctx, automaticOn: false })).toBe('auto_off');
    expect(refusalOf(row, ctx)).toBeNull();
  });

  it('past its expires_at: expired (the prod reminder retried after its lesson began)', () => {
    expect(refusalOf(failed({ expires_at: at(-1) }), ctx)).toBe('expired');
    expect(refusalOf(failed({ expires_at: at(5) }), ctx)).toBeNull();
  });

  it('a lesson-timed row with no deadline expires at its lesson start', () => {
    const row = { template_key: 'lesson_reminder', expires_at: null };
    expect(refusalOf(failed({ ...row, lesson: lesson(-2) }), ctx)).toBe('expired');
    expect(refusalOf(failed({ ...row, lesson: lesson(30) }), ctx)).toBeNull();
  });

  it('a held text that failed restarts its hold, so an old deadline never refuses it', () => {
    const row = failed({ error_code: 'reopen_failed', expires_at: at(-60), template_key: null });
    expect(refusalOf(row, ctx)).toBeNull();
  });

  it('a reminder whose lesson was cancelled: stale (the worker would drop it)', () => {
    const row = failed({ template_key: 'lesson_reminder', lesson: lesson(60, 'cancelled_by_admin') });
    expect(refusalOf(row, ctx)).toBe('stale');
  });

  it('a follow-up to a lead who paused follow-ups: stale', () => {
    const lead = {
      status: 'new' as const,
      follow_up_paused: true,
      last_inbound_at: null,
      created_at: at(-600),
    };
    const row = failed({ template_key: 'follow_up_slots', lead_id: 'l1', lead });
    expect(refusalOf(row, ctx)).toBe('stale');
  });
});

describe('refusalOf: a renewal message is never sent again by hand', () => {
  const PACKAGE = '5b000000-0000-4000-8000-000000000001';
  const heldBack = (over: Partial<RetryRow> = {}) => failed({ error_code: '131049', ...over });

  it.each(Object.values(RENEWAL_KEYS))('%s held back by Meta: stale', (key) => {
    expect(refusalOf(heldBack({ dedup_key: `${key}${PACKAGE}` }), ctx)).toBe('stale');
  });

  it('any other message held back by Meta may be retried, also one a person wrote', () => {
    expect(refusalOf(heldBack({ dedup_key: `lesson_rating:${PACKAGE}` }), ctx)).toBeNull();
    const byHand = { dedup_key: `${RENEWAL_KEYS.link}${PACKAGE}`, created_by: 'a1' };
    expect(refusalOf(heldBack(byHand), ctx)).toBeNull();
  });
});

describe('refusalOf: an uncertain crm send is being checked', () => {
  const uncertain = (over: Partial<RetryRow> = {}) =>
    failed({ error_code: 'uncertain', updated_at: at(-3), ...over });
  const crm = { ...ctx, viaCrm: true };

  it.each(['uncertain', 'crm_uncertain'])('%s under 10 min ago on crm: uncertain_checking', (code) => {
    expect(refusalOf(uncertain({ error_code: code }), crm)).toBe('uncertain_checking');
  });

  it('10 min or more since it failed: the check had its passes, retry allowed', () => {
    expect(refusalOf(uncertain({ updated_at: at(-10) }), crm)).toBeNull();
  });

  it('it already holds a wamid, or it did not go through the crm: allowed', () => {
    expect(refusalOf(uncertain({ wa_message_id: 'wamid.1' }), crm)).toBeNull();
    expect(refusalOf(uncertain(), ctx)).toBeNull();
  });
});
