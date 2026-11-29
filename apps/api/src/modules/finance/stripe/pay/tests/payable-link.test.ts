import { describe, expect, it } from 'vitest';
import { isPayableLink } from '@/modules/finance/stripe/pay/payable-link';
import { linkRow } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

const now = new Date('2026-01-01T00:00:00Z');

describe('isPayableLink', () => {
  it('an open link with a package, nothing pending, before its expiry', () => {
    expect(isPayableLink(linkRow(), now)).toBe(true);
  });

  it('no link, no package or a pending async payment is not payable', () => {
    expect(isPayableLink(null, now)).toBe(false);
    expect(isPayableLink(linkRow({ subscription_id: null }), now)).toBe(false);
    expect(isPayableLink(linkRow({ processing: true }), now)).toBe(false);
  });

  it('an open link past its expiry, or one paid or cancelled, is not payable', () => {
    expect(isPayableLink(linkRow({ expires_at: '2025-12-31T23:59:59Z' }), now)).toBe(false);
    expect(isPayableLink(linkRow({ status: 'paid' }), now)).toBe(false);
    expect(isPayableLink(linkRow({ status: 'cancelled' }), now)).toBe(false);
  });
});
