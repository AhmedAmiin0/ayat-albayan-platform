import { describe, expect, it } from 'vitest';
import type { StatusEvent } from '@/modules/messaging/webhook/webhook.events';
import { outbound, services } from '@/modules/messaging/webhook/tests/webhook.fakes';

// docs/77-crm-campaigns-plan «Bells»: a campaign row that fails rings nobody per row; the
// campaign's own hold rule decides, with one bell per hold.

const failed: StatusEvent = {
  waMessageId: 'wamid.OUT1',
  status: 'failed',
  at: new Date('2027-01-02T09:00:00Z'),
  errorCode: '131026',
  errorText: 'undeliverable',
  conversationId: null,
  pricingCategory: null,
};

describe('StatusService: a failed campaign row', () => {
  it('moves the row and pushes nothing', async () => {
    const s = services();
    s.queries.outboundByWaId.mockResolvedValue(
      outbound({ attempts: 1, template_key: 'offer', origin_kind: 'broadcast' }),
    );
    await s.statuses.handle(failed);
    expect(s.queries.moveStatus).toHaveBeenCalled();
    expect(s.push.notifyAdmins).not.toHaveBeenCalled();
  });

  it('a lesson row that fails still pushes', async () => {
    const s = services();
    s.queries.outboundByWaId.mockResolvedValue(outbound({ attempts: 1, origin_kind: null }));
    await s.statuses.handle(failed);
    expect(s.push.notifyAdmins).toHaveBeenCalledOnce();
  });
});
