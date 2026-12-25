import { describe, expect, it, vi } from 'vitest';
import type { MarketingStops } from '@/common/rules/marketing';
import { MarketingRefusal } from '@/modules/messaging/whatsapp/sender/origin/marketing-refusal';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { WaError } from '@/modules/messaging/whatsapp/whatsapp.types';

const meta = (code: number) => new WaError('refused', { code, status: 400 });

function world() {
  const stop = vi.fn(async () => undefined);
  const refusal = new MarketingRefusal({ stop } as unknown as MarketingStops);
  return { refusal, stop };
}

describe("Meta's 131050", () => {
  it('on a follow-up writes a stop of source meta, with the message id', async () => {
    const w = world();
    const row = dueMessage({ id: 'm1', template_key: 'follow_up_slots' });
    await w.refusal.check(row, meta(131050));
    expect(w.stop).toHaveBeenCalledWith({
      ids: [row.phone_e164],
      source: 'meta',
      byId: null,
      messageId: 'm1',
      target: { entity: 'messages', entityId: 'm1' },
    });
  });

  it('on a broadcast template writes a stop', async () => {
    const w = world();
    await w.refusal.check(dueMessage({ origin_kind: 'broadcast' }), meta(131050));
    expect(w.stop).toHaveBeenCalledTimes(1);
  });

  it.each(['lesson_reminder_24h', 'report_ready', 'booking_confirmation'])(
    'on %s writes nothing',
    async (template_key) => {
      const w = world();
      await w.refusal.check(dueMessage({ template_key }), meta(131050));
      expect(w.stop).not.toHaveBeenCalled();
    },
  );

  it('another refusal writes nothing', async () => {
    const w = world();
    await w.refusal.check(dueMessage({ template_key: 'follow_up_slots' }), meta(131047));
    expect(w.stop).not.toHaveBeenCalled();
  });

  it('a failed stop write never breaks the failure path', async () => {
    const w = world();
    w.stop.mockRejectedValue(new Error('down'));
    await expect(
      w.refusal.check(dueMessage({ template_key: 'follow_up_slots' }), meta(131050)),
    ).resolves.toBeUndefined();
  });
});
