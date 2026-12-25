import { describe, expect, it, vi } from 'vitest';
import type { BroadcastsSettings } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import type { BroadcastRunRepo } from '@/modules/messaging/messaging-jobs/broadcasts/store';
import { BroadcastBeforeSend } from '@/modules/messaging/messaging-jobs/broadcasts/send-check/broadcast-before-send';
import { BeforeSendRegistry } from '@/modules/messaging/whatsapp';

const ROW = {
  messageId: 'b7300000-0000-4000-8000-000000000001',
  originKind: 'broadcast' as const,
  originId: 'b7300000-0000-4000-8000-000000000002',
};

function world(opts: { on?: boolean; check?: unknown; allowed?: boolean } = {}) {
  const repo = {
    sendCheck: vi.fn(() =>
      Promise.resolve(
        opts.check ?? {
          found: true,
          state: 'running',
          person_state: 'queued',
          live: true,
          addresses: ['+966500073101'],
          zone: 'Etc/GMT-12',
        },
      ),
    ),
  };
  const settings = { sectionOn: vi.fn(() => Promise.resolve(opts.on ?? true)) };
  const marketing = { allowed: vi.fn(() => Promise.resolve(opts.allowed ?? true)) };
  const owners = new BeforeSendRegistry();
  const owner = new BroadcastBeforeSend(
    owners,
    repo as unknown as BroadcastRunRepo,
    settings as unknown as BroadcastsSettings,
    marketing,
  );
  owner.onModuleInit();
  return { owners, repo, marketing };
}

describe('BroadcastBeforeSend', () => {
  it('registers itself for broadcast rows and asks the stop list with the addresses', async () => {
    const w = world({ allowed: false });
    await expect(w.owners.ask(ROW, new Date())).resolves.toEqual({
      kind: 'drop',
      reason: 'stopped',
    });
    expect(w.marketing.allowed).toHaveBeenCalledWith({
      addresses: [{ channel: 'whatsapp', externalId: '+966500073101' }],
    });
  });

  it('the switch off: the row waits, even a row the stop list would drop', async () => {
    const w = world({ on: false, allowed: false });
    await expect(w.owners.ask(ROW, new Date())).resolves.toMatchObject({ kind: 'wait' });
  });

  it('an unreadable campaign read makes the row wait a minute, never sends it', async () => {
    const w = world();
    w.repo.sendCheck.mockRejectedValue(new Error('down'));
    await expect(w.owners.ask(ROW, new Date())).resolves.toMatchObject({ kind: 'wait' });
  });

  it('no campaign row found: dropped', async () => {
    const w = world({ check: { found: false } });
    await expect(w.owners.ask(ROW, new Date())).resolves.toEqual({
      kind: 'drop',
      reason: 'cancelled',
    });
  });
});
