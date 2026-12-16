import { describe, expect, it, vi } from 'vitest';
import type { MessageSender } from '@/modules/messaging/whatsapp/sender/message.sender';
import { messageRow } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { MessageViews } from '@/modules/messaging/whatsapp/messages/message.views';
import { MessagesRepo } from '@/modules/messaging/whatsapp/messages/messages.repo';
import { MessagesService } from '@/modules/messaging/whatsapp/messages/messages.service';
import type { RetryRow } from '@/modules/messaging/whatsapp/messages/retry-refusal';

// A retry that cannot succeed is refused with its reason before the row is touched or the sender
// runs (prod 09971900: a reminder retried after its lesson began went straight to expired).

function serviceOf(over: Partial<RetryRow>) {
  const row = { ...messageRow({ status: 'failed', error_code: 'network' }), ...over };
  const queries = { get: vi.fn().mockResolvedValue(row), requeue: vi.fn().mockResolvedValue(row) };
  const kick = vi.fn(async () => undefined);
  const svc = new MessagesService(
    queries as unknown as MessagesRepo,
    { view: vi.fn().mockResolvedValue({}) } as unknown as MessageViews,
    { kick } as unknown as MessageSender,
  );
  return { svc, queries, kick, row };
}

describe('MessagesService.retry refuses a dead retry', () => {
  it('past its deadline: 409 expired, never requeued, the sender not kicked', async () => {
    const { svc, queries, kick, row } = serviceOf({ expires_at: '2020-01-01T00:00:00Z' });
    await expect(svc.retry(row.id, { automaticOn: true })).rejects.toMatchObject({
      response: { code: 'expired' },
    });
    expect(queries.requeue).not.toHaveBeenCalled();
    expect(kick).not.toHaveBeenCalled();
  });

  it('its lesson was cancelled: 409 stale', async () => {
    const lesson = { starts_at: '2099-01-01T00:00:00Z', status: 'cancelled_by_admin' as const };
    const { svc, row } = serviceOf({ template_key: 'lesson_reminder', lesson });
    await expect(svc.retry(row.id, { automaticOn: true })).rejects.toMatchObject({
      response: { code: 'stale' },
    });
  });

  it('a live row is requeued and the sender kicked', async () => {
    const { svc, queries, kick, row } = serviceOf({ expires_at: '2099-01-01T00:00:00Z' });
    await svc.retry(row.id, { automaticOn: true });
    expect(queries.requeue).toHaveBeenCalledWith(row.id, null);
    expect(kick).toHaveBeenCalled();
  });
});

describe('MessagesRepo.get reads what the refusal needs', () => {
  it('an explicit column list with the lesson start/status and the lead columns', async () => {
    const { db, calls } = fakeDb({ messages: [{ data: null }] });
    await new MessagesRepo(db).get('m1');
    const columns = String(calls.find((c) => c.method === 'select')?.args[0]);
    expect(columns).not.toContain('*');
    expect(columns).toContain('lesson:lessons(starts_at, status)');
    expect(columns).toContain('lead:leads(status, follow_up_paused, last_inbound_at, created_at)');
    expect(columns).toMatch(/\bupdated_at\b/);
  });
});
