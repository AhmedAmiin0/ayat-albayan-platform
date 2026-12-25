import { describe, expect, it, vi } from 'vitest';
import type { PushService } from '@/common/push/push.service';
import type { BroadcastsSettings } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import type {
  BroadcastRunRepo,
  CrmBroadcastReadsRepo,
} from '@/modules/messaging/messaging-jobs/broadcasts/store';
import { BroadcastPass } from '@/modules/messaging/messaging-jobs/broadcasts/job/broadcast-pass';

const NOW = new Date('2027-01-02T09:00:00Z');
const ID = 'b7400000-0000-4000-8000-000000000001';
const SENDER = 'b7400000-0000-4000-8000-000000000002';

const campaign = (over: Record<string, unknown> = {}) => ({
  id: ID,
  version: 2,
  name: 'حملة',
  added: 1,
  finished: false,
  hold: { finished_rows: 0, failed_rows: 0, codes: [] },
  ...over,
});

function world(opts: { on?: boolean; campaigns?: unknown[] } = {}) {
  const run = {
    pauseAll: vi.fn(() => Promise.resolve(1)),
    slice: vi.fn(() => Promise.resolve({ campaigns: opts.campaigns ?? [] })),
    move: vi.fn((): Promise<{ data: unknown; error: unknown }> =>
      Promise.resolve({ data: { changed: true }, error: null }),
    ),
    due: vi.fn(() => Promise.resolve([])),
  };
  const reads = {
    room: vi.fn(() => Promise.resolve(180)),
    running: vi.fn(() => Promise.resolve([{ sender_key: SENDER, day_cap: 250 }])),
  };
  const settings = {
    read: vi.fn(() => Promise.resolve({ academy_timezone: 'Asia/Riyadh' })),
    sectionOn: vi.fn(() => Promise.resolve(opts.on ?? true)),
  };
  const push = { notifyAdmins: vi.fn(() => Promise.resolve()) };
  const pass = new BroadcastPass(
    run as unknown as BroadcastRunRepo,
    reads as unknown as CrmBroadcastReadsRepo,
    settings as unknown as BroadcastsSettings,
    push as unknown as PushService,
  );
  return { pass, run, reads, push };
}

describe('one pass of the campaigns job', () => {
  it('the switch off: pauses every campaign once and queues nothing', async () => {
    const w = world({ on: false });
    await w.pass.once(NOW);
    expect(w.run.pauseAll).toHaveBeenCalledWith('section_off');
    expect(w.run.slice).not.toHaveBeenCalled();
  });

  it('on: one slice with the academy day and each sender room, read once a day', async () => {
    const w = world();
    await w.pass.once(NOW);
    await w.pass.once(new Date(NOW.getTime() + 60_000));
    expect(w.run.slice).toHaveBeenCalledWith({
      day_start: '2027-01-02T00:00:00.000Z',
      rooms: { [SENDER]: 180 },
    });
    expect(w.reads.room).toHaveBeenCalledTimes(1);
  });

  it('a hold fact holds the campaign with one bell keyed by its version', async () => {
    const w = world({
      campaigns: [campaign({ hold: { finished_rows: 1, failed_rows: 1, codes: ['131042'] } })],
    });
    await w.pass.once(NOW);
    expect(w.run.move).toHaveBeenCalledWith(
      expect.objectContaining({ from: 'running', to: 'held', seen: { held_reason: 'no_balance' } }),
    );
    expect(w.push.notifyAdmins).toHaveBeenCalledWith(
      'broadcast_held',
      expect.objectContaining({ subject: `broadcast:${ID}:2` }),
    );
  });

  it.each([
    ['someone moved it first', { data: { changed: false, code: 'state_changed' }, error: null }],
    ['the move failed', { data: null, error: { message: 'boom', code: 'XX000' } }],
  ])('a hold that did not happen rings nobody (%s)', async (_why, answer) => {
    const w = world({
      campaigns: [campaign({ hold: { finished_rows: 1, failed_rows: 1, codes: ['131042'] } })],
    });
    w.run.move.mockResolvedValueOnce(answer);
    await w.pass.once(NOW);
    expect(w.push.notifyAdmins).not.toHaveBeenCalled();
  });

  it('a finished campaign ends; a running one with no fact is left alone', async () => {
    const w = world({ campaigns: [campaign({ finished: true }), campaign({ id: SENDER })] });
    await w.pass.once(NOW);
    expect(w.run.move).toHaveBeenCalledTimes(1);
    expect(w.run.move).toHaveBeenCalledWith(expect.objectContaining({ to: 'done' }));
    expect(w.push.notifyAdmins).not.toHaveBeenCalled();
  });
});
