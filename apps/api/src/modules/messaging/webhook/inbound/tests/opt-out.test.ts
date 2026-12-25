import { describe, expect, it, vi } from 'vitest';
import type { MarketingStops } from '@/common/rules/marketing';
import { InboundOptOut } from '@/modules/messaging/webhook/inbound/webhook.opt-out';
import type { WebhookRepo } from '@/modules/messaging/webhook/shared/webhook.repo';
import type { InboundEvent } from '@/modules/messaging/webhook/webhook.events';

const PHONE = '+966500071601';
const GUARDIAN = { id: '4fa05e96-1db2-4042-91c2-5e6f708192a3', name: 'ولي أمر' };
const family = { guardian: GUARDIAN, teacher: null, lead: null };
const event = (over: Partial<InboundEvent>) =>
  ({
    waMessageId: 'wamid.e2e',
    body: null,
    replyKey: null,
    replyTo: null,
    ...over,
  }) as InboundEvent;

function world(answeredTemplate: string | null = null) {
  const stop = vi.fn(async () => undefined);
  const outboundByWaId = vi.fn(async () =>
    answeredTemplate ? { template_key: answeredTemplate } : null,
  );
  const optOut = new InboundOptOut(
    { outboundByWaId } as unknown as WebhookRepo,
    { stop } as unknown as MarketingStops,
  );
  return { optOut, stop, outboundByWaId };
}

describe('a marketing stop by a person who is not a lead', () => {
  it('a whole stop phrase writes a stop of source word', async () => {
    const w = world();
    await w.optOut.check({
      m: event({ body: 'وقف الرسائل' }),
      leadId: null,
      sender: { who: family, phone: PHONE },
    });
    expect(w.stop).toHaveBeenCalledWith({
      ids: [PHONE],
      source: 'word',
      byId: null,
      target: { entity: 'guardians', entityId: GUARDIAN.id },
    });
  });

  it('our stop button writes a stop of source button', async () => {
    const w = world();
    await w.optOut.check({
      m: event({ replyKey: 'stop:x', body: 'إيقاف' }),
      leadId: null,
      sender: { who: family, phone: PHONE },
    });
    expect(w.stop).toHaveBeenCalledWith(expect.objectContaining({ source: 'button' }));
  });

  it('a stop word inside a longer sentence changes nothing', async () => {
    const w = world();
    await w.optOut.check({
      m: event({ body: 'ممكن وقف الحلقة بكرة' }),
      leadId: null,
      sender: { who: family, phone: PHONE },
    });
    expect(w.stop).not.toHaveBeenCalled();
  });

  it('the package phrase from a family is left to staff, unless it answers a marketing message', async () => {
    const w = world();
    const m = event({ body: 'إلغاء الاشتراك' });
    await w.optOut.check({ m, leadId: null, sender: { who: family, phone: PHONE } });
    expect(w.stop).not.toHaveBeenCalled();
    const marketing = world('follow_up_slots');
    await marketing.optOut.check({
      m: { ...m, replyTo: 'wamid.ours' },
      leadId: null,
      sender: { who: family, phone: PHONE },
    });
    expect(marketing.stop).toHaveBeenCalledTimes(1);
  });

  it("a lead's stop keeps today's path: nothing written here", async () => {
    const w = world();
    const lead = {
      guardian: null,
      teacher: null,
      lead: { id: 'l1', name: null, follow_up_stage: 0 },
    };
    await w.optOut.check({
      m: event({ body: 'وقف' }),
      leadId: 'l1',
      sender: { who: lead, phone: PHONE },
    });
    expect(w.stop).not.toHaveBeenCalled();
  });

  it('a failed stop write never throws (the stored message is kept)', async () => {
    const w = world();
    w.stop.mockRejectedValue(new Error('down'));
    const m = event({ body: 'وقف' });
    await expect(
      w.optOut.check({ m, leadId: null, sender: { who: family, phone: PHONE } }),
    ).resolves.toBeUndefined();
  });
});
