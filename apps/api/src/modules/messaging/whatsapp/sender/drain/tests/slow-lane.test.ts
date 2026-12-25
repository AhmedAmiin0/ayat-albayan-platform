import { describe, expect, it, vi } from 'vitest';
import type { SendGate } from '@/modules/messaging/whatsapp/gate/send-gate';
import type { MessageWorker, SendJob } from '@/modules/messaging/whatsapp/sender/message.worker';
import { dueMessage, fakeSwitches } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import type { PassItem } from '@/modules/messaging/whatsapp/sender/drain/drain-lanes';
import { LaneLocks } from '@/modules/messaging/whatsapp/sender/drain/lane-locks';
import { SlowLane } from '@/modules/messaging/whatsapp/sender/drain/slow-lane';

const NOW = new Date('2026-12-25T08:00:00Z');
const slowItem = (n: number): PassItem => ({
  job: {
    row: dueMessage({
      id: `slow-${n}`,
      phone_e164: `+9665000713${String(n).padStart(2, '0')}`,
      send_lane: 'slow',
      origin_kind: 'broadcast',
      template_key: 'booking_confirmation',
    }),
    template: null,
    now: NOW,
  },
  pause: 'notifications',
});

function world(opts: { waiting?: boolean; dueAfter?: number; open?: boolean } = {}) {
  const gate = fakeSwitches();
  gate.open.mockResolvedValue(opts.open ?? true);
  gate.automaticOn.mockResolvedValue(true);
  const sent: string[] = [];
  const worker = {
    process: vi.fn(async (job: SendJob) => {
      sent.push(job.row.id);
      return 'sent';
    }),
  };
  const anyDue = vi.fn(async () => sent.length >= (opts.dueAfter ?? Infinity));
  const items = vi.fn(async () => Array.from({ length: 5 }, (_, i) => slowItem(i)));
  const waiting = vi.fn(async () => opts.waiting ?? true);
  const locks = new LaneLocks();
  const lane = new SlowLane({
    gate: gate as unknown as SendGate,
    worker: worker as unknown as MessageWorker,
    locks,
    waiting,
    anyDue,
    items,
  });
  return { lane, sent, anyDue, items, waiting, gate, locks, worker };
}

describe('the slow lane', () => {
  it('no slow row waiting: one cheap read and nothing more', async () => {
    const w = world({ waiting: false });
    await w.lane.run(NOW);
    expect(w.waiting).toHaveBeenCalledTimes(1);
    expect(w.items).not.toHaveBeenCalled();
    expect(w.gate.open).not.toHaveBeenCalled();
  });

  it('sends at most its batch, asking the switches and the other lanes before EACH row', async () => {
    const w = world();
    const summary = await w.lane.run(NOW);
    expect(w.sent).toHaveLength(5);
    expect(summary.sent).toBe(5);
    expect(w.gate.open).toHaveBeenCalledTimes(5);
    expect(w.anyDue).toHaveBeenCalledTimes(5);
    expect(w.anyDue).toHaveBeenCalledWith(expect.any(Date), 'main');
  });

  it('a row of its lane falling due ends the pass before the next slow row', async () => {
    const w = world({ dueAfter: 2 });
    await w.lane.run(NOW);
    expect(w.sent).toEqual(['slow-0', 'slow-1']);
  });

  it('the switches closed: nothing is sent', async () => {
    const w = world({ open: false });
    await w.lane.run(NOW);
    expect(w.sent).toEqual([]);
  });

  it("holds a number's lock for one send at most", async () => {
    const w = world();
    const order: string[] = [];
    w.worker.process.mockImplementation(async (job: SendJob) => {
      order.push(`slow:${job.row.id}`);
      await new Promise((r) => setTimeout(r, 1));
      return 'sent';
    });
    const slow = w.lane.run(NOW);
    await new Promise((r) => setTimeout(r, 0));
    const reminder = w.locks.run('notifications', async () => order.push('reminder'));
    await Promise.all([slow, reminder]);
    expect(order.indexOf('reminder')).toBeLessThanOrEqual(2);
  });
});
