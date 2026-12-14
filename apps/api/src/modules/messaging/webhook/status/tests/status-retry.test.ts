import { MAX_SEND_ATTEMPTS } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { deliveryPatch } from '@/modules/messaging/webhook/status/status-retry';
import { outbound } from '@/modules/messaging/webhook/tests/webhook.fakes';
import type { StatusEvent } from '@/modules/messaging/webhook/webhook.events';

// Meta accepted a send, then failed it with an outage code: our row goes back to the queue.

const AT = new Date('2026-12-14T05:01:30Z');
const ev = (over: Partial<StatusEvent> = {}): StatusEvent => ({
  waMessageId: 'wamid.1',
  status: 'failed',
  at: AT,
  errorCode: '131000',
  errorText: 'Something went wrong',
  conversationId: null,
  pricingCategory: null,
  ...over,
});

describe('deliveryPatch', () => {
  it('failed with an outage code on our row: queued after the backoff, Meta’s code kept', () => {
    expect(deliveryPatch(outbound(), ev())).toEqual({
      status: 'queued',
      next_attempt_at: '2026-12-14T05:02:30.000Z',
      error_code: '131000',
      error_text: 'Something went wrong',
    });
    const second = deliveryPatch(outbound({ attempts: 2 }), ev());
    expect(second).toMatchObject({ status: 'queued', next_attempt_at: '2026-12-14T05:06:30.000Z' });
  });

  it('throttling (130429) retries too; a code in another shape never does', () => {
    const throttled = deliveryPatch(outbound(), ev({ errorCode: '130429' }));
    expect(throttled).toMatchObject({ status: 'queued' });
    const odd = deliveryPatch(outbound(), ev({ errorCode: '131000x' }));
    expect(odd).toMatchObject({ status: 'failed' });
  });

  it('the last try, a per-message code or no code: failed as before', () => {
    const last = outbound({ attempts: MAX_SEND_ATTEMPTS });
    expect(deliveryPatch(last, ev())).toMatchObject({ status: 'failed', error_code: '131000' });
    const undeliverable = deliveryPatch(outbound(), ev({ errorCode: '131026' }));
    expect(undeliverable).toMatchObject({ status: 'failed', error_code: '131026' });
    const unknown = deliveryPatch(outbound(), ev({ errorCode: null }));
    expect(unknown).toMatchObject({ status: 'failed', error_code: 'unknown' });
  });

  it('a retry that would come at or after its expiry fails now, to be pushed in time', () => {
    const reminder = outbound({ expires_at: '2026-12-14T05:02:30+00:00' });
    expect(deliveryPatch(reminder, ev())).toMatchObject({ status: 'failed', error_code: '131000' });
    const later = outbound({ expires_at: '2026-12-14T06:00:00+00:00' });
    expect(deliveryPatch(later, ev())).toMatchObject({ status: 'queued' });
  });

  it('a message sent outside the app (attempts 0) is never resent', () => {
    expect(deliveryPatch(outbound({ attempts: 0 }), ev())).toMatchObject({ status: 'failed' });
  });

  it('a requeued row ignores every late status of its dead send', () => {
    const requeued = outbound({ status: 'queued' });
    for (const status of ['sent', 'delivered', 'read', 'failed'] as const) {
      expect(deliveryPatch(requeued, ev({ status }))).toBeNull();
    }
  });

  it('other statuses move as before; a read row is not failed', () => {
    const delivered = ev({ status: 'delivered', errorCode: null, errorText: null });
    expect(deliveryPatch(outbound(), delivered)).toMatchObject({ status: 'delivered' });
    expect(deliveryPatch(outbound({ status: 'read' }), ev())).toBeNull();
  });
});
