import { describe, expect, it, vi } from 'vitest';
import type { CrmSectionGate } from '@/modules/messaging/numbers/crm/gate';
import { InboxAutoAssignJob } from '@/modules/messaging/numbers/crm/inbox/jobs/inbox-auto-assign.job';
import type { InboxJobsSettings } from '@/modules/messaging/numbers/crm/inbox/jobs/inbox-jobs.settings';
import { InboxSnoozeWakeJob } from '@/modules/messaging/numbers/crm/inbox/jobs/inbox-snooze-wake.job';
import type { CrmInboxJobsRepo } from '@/modules/messaging/numbers/crm/inbox/store';

const NOW = new Date('2026-12-18T08:00:00.000Z');
const gateOf = (on: boolean) => ({ on: vi.fn(async () => on) }) as unknown as CrmSectionGate;
const settingsOf = (auto: boolean) =>
  ({ autoAssign: vi.fn(async () => auto) }) as unknown as InboxJobsSettings;

function repo() {
  const claimed = new Set<string>();
  const r = {
    wake: vi.fn(async () => ['c1']),
    unassigned: vi.fn(async () =>
      [
        { conversation_id: 'c1', owner_id: null },
        { conversation_id: 'c2', owner_id: null },
        { conversation_id: 'c3', owner_id: 'p1' },
      ].filter((c) => !claimed.has(c.conversation_id)),
    ),
    turns: vi.fn(async () => [
      { profile_id: 'p1', available: false, last_assigned_at: null },
      { profile_id: 'p2', available: true, last_assigned_at: '2026-12-17T08:00:00.000Z' },
    ]),
    claimMany: vi.fn(async (pairs: { conversation_id: string }[]) => {
      const won = pairs.map((p) => p.conversation_id).filter((c) => !claimed.has(c));
      won.forEach((c) => claimed.add(c));
      return won;
    }),
  };
  return { r, repo: r as unknown as CrmInboxJobsRepo };
}

describe('InboxSnoozeWakeJob', () => {
  it('wakes the due snoozes at the server time while the inbox is on', async () => {
    const { r, repo: jobs } = repo();
    expect(await new InboxSnoozeWakeJob(gateOf(true), jobs).runOnce(NOW)).toEqual(['c1']);
    expect(r.wake).toHaveBeenCalledWith(NOW.toISOString());
  });

  it('skips while the inbox is off', async () => {
    const { r, repo: jobs } = repo();
    expect(await new InboxSnoozeWakeJob(gateOf(false), jobs).runOnce(NOW)).toEqual([]);
    expect(r.wake).not.toHaveBeenCalled();
  });
});

describe('InboxAutoAssignJob', () => {
  it('owner-less leads go to the available people by turn, owned ones to the owner', async () => {
    const { r, repo: jobs } = repo();
    const job = new InboxAutoAssignJob(gateOf(true), settingsOf(true), jobs);
    expect(await job.runOnce(NOW)).toEqual(['c1', 'c2', 'c3']);
    expect(r.claimMany).toHaveBeenCalledTimes(1);
    expect(r.claimMany).toHaveBeenCalledWith([
      { conversation_id: 'c1', profile_id: 'p2' },
      { conversation_id: 'c2', profile_id: 'p2' },
      { conversation_id: 'c3', profile_id: 'p1' },
    ]);
  });

  it('is idempotent: a second run claims nothing again', async () => {
    const { repo: jobs } = repo();
    const job = new InboxAutoAssignJob(gateOf(true), settingsOf(true), jobs);
    await job.runOnce(NOW);
    expect(await job.runOnce(NOW)).toEqual([]);
  });

  it('skips while the inbox or sales_auto_assign is off', async () => {
    for (const [on, auto] of [
      [false, true],
      [true, false],
    ] as const) {
      const { r, repo: jobs } = repo();
      expect(await new InboxAutoAssignJob(gateOf(on), settingsOf(auto), jobs).runOnce(NOW)).toEqual(
        [],
      );
      expect(r.unassigned).not.toHaveBeenCalled();
    }
  });
});
