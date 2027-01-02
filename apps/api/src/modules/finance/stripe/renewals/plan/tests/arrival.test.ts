import { describe, expect, it } from 'vitest';
import { arrivalOf } from '@/modules/finance/stripe/renewals/plan/arrival';
import type { SentMessage } from '@/modules/finance/stripe/renewals/plan/plan.types';
import { ago, NOW } from '@/modules/finance/stripe/renewals/tests/renewal.builder';

const message = (over: Partial<SentMessage> = {}): SentMessage => ({
  status: 'queued',
  error_code: null,
  error_text: null,
  expires_at: ago(-1),
  ...over,
});
const refused = (text: string) =>
  message({ status: 'failed', error_code: 'crm_meta_error', error_text: text });
const failed = (error_code: string | null) => message({ status: 'failed', error_code });

describe('arrivalOf: what became of a message to the family', () => {
  it.each(['delivered', 'read', 'sent_manually'] as const)('%s: arrived', (status) => {
    expect(arrivalOf(message({ status, expires_at: ago(1) }), NOW)).toBe('arrived');
  });

  it('sent without a delivery report: pending, also past its time', () => {
    expect(arrivalOf(message({ status: 'sent', expires_at: ago(1) }), NOW)).toBe('pending');
  });

  it.each([
    ['before its time', ago(-1), 'pending'],
    ['without a time', null, 'pending'],
    ['at its time', NOW.toISOString(), 'failed'],
    ['past its time', ago(1), 'failed'],
  ] as const)('queued %s: %s', (_name, expires_at, arrival) => {
    expect(arrivalOf(message({ expires_at }), NOW)).toBe(arrival);
  });

  it('refused with 131049, by Meta or through the CRM: held back', () => {
    expect(arrivalOf(failed('131049'), NOW)).toBe('held_back');
    expect(arrivalOf(refused('Meta API error: (#131049) not delivered'), NOW)).toBe('held_back');
  });

  it.each(['uncertain', 'crm_uncertain', 'handed_off'])('%s may have arrived: pending', (code) => {
    expect(arrivalOf(failed(code), NOW)).toBe('pending');
  });

  it.each(['131050', '131026', 'expired', 'auto_off', 'stale', null])('%s: failed', (code) => {
    expect(arrivalOf(failed(code), NOW)).toBe('failed');
  });

  it('another refusal through the CRM, or the same number under another code: failed', () => {
    expect(arrivalOf(refused('Meta API error: (#131050) opted out'), NOW)).toBe('failed');
    expect(
      arrivalOf(message({ ...refused('(#131049)'), error_code: 'crm_bad_request' }), NOW),
    ).toBe('failed');
    expect(arrivalOf(message({ status: 'failed', error_code: 'crm_meta_error' }), NOW)).toBe(
      'failed',
    );
  });

  it('no such message: failed', () => {
    expect(arrivalOf(null, NOW)).toBe('failed');
  });
});
