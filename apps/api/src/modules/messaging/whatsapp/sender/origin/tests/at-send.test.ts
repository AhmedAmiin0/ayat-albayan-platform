import { describe, expect, it, vi } from 'vitest';
import { AtSend } from '@/modules/messaging/whatsapp/sender/origin/at-send';
import type { AtSendRepo } from '@/modules/messaging/whatsapp/sender/origin/at-send.repo';
import { BeforeSendRegistry } from '@/modules/messaging/whatsapp/sender/origin/before-send.registry';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import type { DueMessage } from '@/modules/messaging/whatsapp/sender/sender.due';
import type { SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';

const NOW = new Date('2026-12-25T08:00:00Z');
const LATER = new Date('2026-12-25T09:00:00Z');

function world(opts: { allowed?: boolean } = {}) {
  const queries = {
    staffAtSend: vi.fn(async () => undefined),
    expire: vi.fn(async () => undefined),
  };
  const repo = { reschedule: vi.fn(async () => undefined) };
  const marketing = { allowed: vi.fn(async () => opts.allowed ?? true) };
  const owners = new BeforeSendRegistry();
  const atSend = new AtSend(
    queries as unknown as SenderRepo,
    owners,
    repo as unknown as AtSendRepo,
    marketing,
  );
  return { atSend, queries, repo, marketing, owners };
}

const base: Partial<DueMessage> = { template_key: null, body: 'نص', lesson: null, lesson_id: null };
const job = (row: Partial<DueMessage>) => ({ row: dueMessage({ ...base, ...row }), now: NOW });
const origin = (kind: string): Partial<DueMessage> => ({
  origin_kind: kind,
  origin_id: '3e9f4d85-0ca1-4f31-80b1-4d5e6f708192',
  send_lane: 'slow',
});

describe('AtSend: rows without an origin', () => {
  it("ask nobody: today's path", async () => {
    const w = world();
    const ask = vi.spyOn(w.owners, 'ask');
    await expect(w.atSend.check(job({}))).resolves.toBeNull();
    expect(ask).not.toHaveBeenCalled();
    expect(w.marketing.allowed).not.toHaveBeenCalled();
  });

  it.each([
    'lesson_reminder_24h',
    'booking_confirmation',
    'report_ready',
    'renewal_due',
    'account_code',
  ])('%s never asks the stop list, even for a stopped person', async (template_key) => {
    const w = world({ allowed: false });
    await expect(w.atSend.check(job({ template_key, lesson: null }))).resolves.toBeNull();
    expect(w.marketing.allowed).not.toHaveBeenCalled();
  });

  it('a follow-up to a stopped person is dropped as stale', async () => {
    const w = world({ allowed: false });
    const lead = {
      name: null,
      status: 'no_reply' as const,
      follow_up_paused: false,
      last_inbound_at: null,
      created_at: '2026-12-01T00:00:00Z',
    };
    const out = await w.atSend.check(
      job({ template_key: 'follow_up_slots', lead_id: 'l1', lead, lesson: null }),
    );
    expect(out).toBe('stale');
    expect(w.queries.expire).toHaveBeenCalledWith(expect.any(String), {
      code: 'stale',
      text: 'marketing stopped',
    });
  });
});

describe('AtSend: rows a job wrote', () => {
  it('no owner registered: dropped with a named reason, never sent', async () => {
    const w = world();
    await expect(w.atSend.check(job(origin('broadcast')))).resolves.toBe('stale');
    expect(w.queries.expire).toHaveBeenCalledWith(expect.any(String), {
      code: 'stale',
      text: 'dropped: no_owner:broadcast',
    });
  });

  it('the owner says wait: the row comes due again then', async () => {
    const w = world();
    w.owners.register('automation', { beforeSend: async () => ({ kind: 'wait', until: LATER }) });
    await expect(w.atSend.check(job(origin('automation')))).resolves.toBe('skipped');
    expect(w.repo.reschedule).toHaveBeenCalledWith(expect.any(String), LATER);
  });

  it('the owner says drop: dropped with its reason', async () => {
    const w = world();
    w.owners.register('answer', { beforeSend: async () => ({ kind: 'drop', reason: 'replied' }) });
    await expect(w.atSend.check(job(origin('answer')))).resolves.toBe('stale');
  });

  it('a failing owner: the row waits a minute, it never goes unasked', async () => {
    const w = world();
    w.owners.register('api', {
      beforeSend: async () => {
        throw new Error('down');
      },
    });
    await expect(w.atSend.check(job(origin('api')))).resolves.toBe('skipped');
    expect(w.repo.reschedule).toHaveBeenCalledWith(
      expect.any(String),
      new Date(NOW.getTime() + 60_000),
    );
  });

  it('a marketing origin the owner sends is asked against the stop list again', async () => {
    const w = world({ allowed: false });
    w.owners.register('broadcast', { beforeSend: async () => ({ kind: 'send' }) });
    await expect(w.atSend.check(job(origin('broadcast')))).resolves.toBe('stale');
    expect(w.queries.expire).toHaveBeenCalledWith(expect.any(String), {
      code: 'stale',
      text: 'dropped: opted_out',
    });
  });

  it('an answer is not marketing: sent although the person stopped marketing', async () => {
    const w = world({ allowed: false });
    w.owners.register('answer', { beforeSend: async () => ({ kind: 'send' }) });
    await expect(w.atSend.check(job(origin('answer')))).resolves.toBeNull();
  });

  it('the owner sees ids only', async () => {
    const w = world();
    const beforeSend = vi.fn(async () => ({ kind: 'send' as const }));
    w.owners.register('broadcast', { beforeSend });
    await w.atSend.check(job({ ...origin('broadcast'), id: 'm1' }));
    expect(beforeSend).toHaveBeenCalledWith({
      messageId: 'm1',
      originKind: 'broadcast',
      originId: '3e9f4d85-0ca1-4f31-80b1-4d5e6f708192',
    });
  });
});
