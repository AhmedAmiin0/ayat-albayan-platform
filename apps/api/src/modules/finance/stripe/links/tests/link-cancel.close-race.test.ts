import { describe, expect, it } from 'vitest';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import { linkRow } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import { closeWorld } from './link-close.fakes';

const ID = linkRow().id;
const UNPAID = { status: 'unpaid', paid: 0 } as const;
type World = ReturnType<typeof closeWorld>;

/** Runs `change` right after the link was read for the first time. */
function afterFirstRead(w: World, change: (link: LinkRow) => LinkRow): void {
  w.links.get.mockImplementationOnce(async () => {
    const read = w.state.link;
    if (read) w.state.link = change(read);
    return read;
  });
}

describe('LinkCancel.close while something else changes the link', () => {
  it('already cancelled by a person: only its package is released', async () => {
    const w = closeWorld({ link: { status: 'cancelled' }, own: UNPAID });
    expect(await w.cancel.close(ID, 'actor')).toBe('ended');
    expect(w.log).toEqual(['package cancelled']);
    expect(w.audit.record).not.toHaveBeenCalled();
  });

  it('a second call on an ended link changes nothing more', async () => {
    const w = closeWorld({ own: UNPAID });
    await w.cancel.close(ID, 'actor');
    const before = [...w.log];
    expect(await w.cancel.close(ID, 'actor')).toBe('ended');
    expect(w.log).toEqual(before);
  });

  it('cancelled by a person while its page stayed open at Stripe: that page is closed too', async () => {
    const w = closeWorld({
      link: { status: 'cancelled', stripe_session_id: 's1' },
      own: UNPAID,
      sessions: { s1: 'open' },
    });
    expect(await w.cancel.close(ID, 'actor')).toBe('ended');
    expect(w.log).toEqual(['s1 expired', 'package cancelled']);
  });

  it('«pay now» opened a page meanwhile: that page is closed before the package goes', async () => {
    const w = closeWorld({ own: UNPAID, sessions: { s2: 'open' } });
    afterFirstRead(w, (link) => ({ ...link, stripe_session_id: 's2' }));
    expect(await w.cancel.close(ID, 'actor')).toBe('ended');
    expect(w.log).toEqual(['link cancelled', 's2 expired', 'package cancelled']);
  });

  it('the family paid on the page that was opened meanwhile: its package is not taken away', async () => {
    const w = closeWorld({ own: UNPAID, sessions: { s2: 'complete' } });
    afterFirstRead(w, (link) => ({ ...link, stripe_session_id: 's2' }));
    expect(await w.cancel.close(ID, 'actor')).toBe('busy');
    expect(w.cancels.cancel).not.toHaveBeenCalled();
  });

  it('the payment was recorded between the read and the write: busy, the package stays', async () => {
    const w = closeWorld({ own: UNPAID });
    afterFirstRead(w, (link) => ({ ...link, status: 'paid' }));
    expect(await w.cancel.close(ID, 'actor')).toBe('busy');
    expect(w.log).toEqual([]);
  });

  it('a page that was paid, but whose money the platform refused, does not hold the link', async () => {
    const w = closeWorld({
      link: { stripe_session_id: 's1' },
      own: { status: 'active', paid: 120 },
      sessions: { s1: 'complete' },
    });
    expect(await w.cancel.close(ID, 'actor')).toBe('ended');
    expect(w.log).toEqual(['link cancelled']);
  });

  it('a link that is gone has nothing left to end', async () => {
    const w = closeWorld();
    w.state.link = null;
    expect(await w.cancel.close(ID, 'actor')).toBe('ended');
  });
});
