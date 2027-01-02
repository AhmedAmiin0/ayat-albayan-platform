import { describe, expect, it } from 'vitest';
import { linkRow } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import { closeWorld } from './link-close.fakes';

const ID = linkRow().id;
const ACTOR = 'actor';
const UNPAID = { status: 'unpaid', paid: 0 } as const;

describe('LinkCancel.close: an open link', () => {
  it('without a session and without a package: cancelled, and audited as nobody’s act', async () => {
    const w = closeWorld();
    expect(await w.cancel.close(ID, ACTOR)).toBe('ended');
    expect(w.log).toEqual(['link cancelled']);
    expect(w.audit.record).toHaveBeenCalledWith({
      actorId: null,
      entity: 'payment_links',
      entityId: ID,
      action: 'cancel',
    });
  });

  it('closes the page at Stripe first, then the link, then its unpaid package', async () => {
    const w = closeWorld({
      link: { stripe_session_id: 's1', subscription_id: 'own-package' },
      own: UNPAID,
      sessions: { s1: 'open' },
    });
    expect(await w.cancel.close(ID, ACTOR)).toBe('ended');
    expect(w.log).toEqual(['s1 expired', 'link cancelled', 'package cancelled']);
  });

  it('a package that was not attached yet is found by the request id and released too', async () => {
    const w = closeWorld({ link: { subscription_id: null }, own: UNPAID });
    expect(await w.cancel.close(ID, ACTOR)).toBe('ended');
    expect(w.cancels.cancel).toHaveBeenCalledWith(expect.objectContaining({ id: 'own-package' }), {
      actorId: ACTOR,
      reason: 'payment_link_unused',
    });
  });

  it('its package was paid another way: the link ends and the package is left alone', async () => {
    const w = closeWorld({ own: { status: 'active', paid: 120 } });
    expect(await w.cancel.close(ID, ACTOR)).toBe('ended');
    expect(w.log).toEqual(['link cancelled']);
  });

  it('a session whose time is over needs no word to Stripe', async () => {
    const w = closeWorld({ link: { stripe_session_id: 's1' }, sessions: { s1: 'expired' } });
    expect(await w.cancel.close(ID, ACTOR)).toBe('ended');
    expect(w.checkout.expire).not.toHaveBeenCalled();
  });
});

describe('LinkCancel.close: package_stays', () => {
  it('a person sent a new link for the same unpaid package: only the old link ends', async () => {
    const byHand = { id: 'by-hand', client_request_id: 'by-hand', subscription_id: 'own-package' };
    const w = closeWorld({ own: UNPAID, others: [linkRow(byHand)] });
    expect(await w.cancel.close(ID, ACTOR)).toBe('package_stays');
    expect(w.log).toEqual(['link cancelled']);
  });

  it('an unpaid package with booked lessons is kept, and the answer says so', async () => {
    const w = closeWorld({ own: { ...UNPAID, booked: 8 } });
    expect(await w.cancel.close(ID, ACTOR)).toBe('package_stays');
    expect(w.log).toEqual(['link cancelled']);
  });

  it('a package the cancel refuses (a lesson was used) is kept, and nothing is thrown', async () => {
    const w = closeWorld({ own: UNPAID });
    w.cancels.cancel.mockRejectedValue(new Error('has_lessons'));
    expect(await w.cancel.close(ID, ACTOR)).toBe('package_stays');
  });
});

describe('LinkCancel.close: busy, and nothing was changed', () => {
  it.each([
    ['paid', { status: 'paid' }],
    ['a payment under way', { processing: true }],
  ])('%s', async (_why, link) => {
    const w = closeWorld({ link, own: UNPAID });
    expect(await w.cancel.close(ID, ACTOR)).toBe('busy');
    expect(w.log).toEqual([]);
  });

  it('the page at Stripe is complete: its payment is on the way to the unpaid package', async () => {
    const w = closeWorld({
      link: { stripe_session_id: 's1' },
      own: UNPAID,
      sessions: { s1: 'complete' },
    });
    expect(await w.cancel.close(ID, ACTOR)).toBe('busy');
    expect(w.log).toEqual([]);
  });

  it('Stripe cannot be reached, has no key, or does not close the page', async () => {
    const start = { link: { stripe_session_id: 's1' }, own: UNPAID, sessions: { s1: 'open' } };
    const down = closeWorld({ ...start, sessions: { s1: 'open' } });
    down.checkout.retrieve.mockRejectedValue(new Error('no answer'));
    const keyless = closeWorld({ ...start, sessions: { s1: 'open' } });
    keyless.clients.client.mockRejectedValue(new Error('stripe_not_configured'));
    const stuck = closeWorld({ ...start, sessions: { s1: 'open' } });
    stuck.checkout.expire.mockRejectedValue(new Error('no answer'));
    for (const w of [down, keyless, stuck]) {
      expect(await w.cancel.close(ID, ACTOR)).toBe('busy');
      expect(w.log).toEqual([]);
    }
  });
});
