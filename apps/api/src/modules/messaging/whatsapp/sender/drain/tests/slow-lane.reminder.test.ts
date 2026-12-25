import { describe, expect, it, vi } from 'vitest';
import type { SendGate } from '@/modules/messaging/whatsapp/gate/send-gate';
import type { MessageWorker, SendJob } from '@/modules/messaging/whatsapp/sender/message.worker';
import { dueMessage, fakeSwitches } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { drainLanes } from '@/modules/messaging/whatsapp/sender/drain/drain-lanes';
import { LaneLocks } from '@/modules/messaging/whatsapp/sender/drain/lane-locks';
import { SlowLane } from '@/modules/messaging/whatsapp/sender/drain/slow-lane';
import { emptySummary } from '@/modules/messaging/whatsapp/sender/pass';

// A lesson reminder that falls due while 50 slow rows wait goes out next: the slow pass stops at
// its next row, and the main drain of the same number waits for one slow send at most.

const NOW = new Date('2026-12-25T08:00:00Z');
const slow = Array.from({ length: 50 }, (_, n) =>
  dueMessage({
    id: `slow-${n}`,
    phone_e164: `+96650007140${n % 10}`,
    send_lane: 'slow',
    origin_kind: 'broadcast',
  }),
);
const reminder = dueMessage({ id: 'reminder', template_key: 'lesson_reminder_24h' });

describe('a lesson reminder beside 50 slow rows', () => {
  it('goes out next', async () => {
    const gate = fakeSwitches();
    gate.open.mockResolvedValue(true);
    gate.automaticOn.mockResolvedValue(true);
    const sent: string[] = [];
    let reminderDue = false;
    const worker = {
      process: vi.fn(async (job: SendJob) => {
        sent.push(job.row.id);
        if (sent.length === 2) reminderDue = true;
        await new Promise((r) => setTimeout(r, 1));
        return 'sent';
      }),
      deferRest: vi.fn(),
    };
    const locks = new LaneLocks();
    const deps = {
      gate: gate as unknown as SendGate,
      worker: worker as unknown as MessageWorker,
      locks,
    };
    const queue = [...slow];
    const lane = new SlowLane({
      ...deps,
      waiting: async () => queue.length > 0,
      anyDue: async () => reminderDue && !sent.includes('reminder'),
      items: async () =>
        queue.splice(0, 5).map((row) => ({
          job: { row, template: null, now: NOW },
          pause: 'notifications',
        })),
    });
    const slowPass = lane.run(NOW);
    await vi.waitFor(() => expect(reminderDue).toBe(true));
    const run = { summary: emptySummary(), paused: new Set<string>() };
    const main = drainLanes({ ...deps, pooled: new Set(), size: 1, stopping: () => false }, run, [
      { job: { row: reminder, template: null, now: NOW }, pause: 'notifications' },
    ]);
    await Promise.all([slowPass, main]);
    expect(sent.slice(0, 3)).toEqual(['slow-0', 'slow-1', 'reminder']);
    expect(sent).toHaveLength(3);
  });
});
