import { describe, expect, it, vi } from 'vitest';
import type { PushService } from '@/common/push/push.service';
import type { MessageDispatch } from '@/modules/messaging/whatsapp/sender/message.dispatch';
import { MessageWorker } from '@/modules/messaging/whatsapp/sender/message.worker';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import type { SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';

// A row its job dropped before it went: stored as dropped with the bare reason, rings nobody.

describe('MessageWorker: a dropped job row', () => {
  it('is failed as dropped with the bare reason, never sent, no push', async () => {
    const queries = { staffAtSend: vi.fn(), expire: vi.fn(), claim: vi.fn(), failure: vi.fn() };
    const dispatch = { send: vi.fn(), ready: vi.fn(), multi: false };
    const push = { notifyAdmins: vi.fn() };
    const worker = new MessageWorker(
      queries as unknown as SenderRepo,
      dispatch as unknown as MessageDispatch,
      push as unknown as PushService,
    );
    const row = dueMessage({ template_key: 'offer', origin_kind: 'broadcast', send_lane: 'slow' });
    const now = new Date('2026-12-25T08:00:00Z');
    await expect(worker.process({ row, template: null, now, autoOn: true })).resolves.toBe('stale');
    expect(queries.expire).toHaveBeenCalledWith(row.id, { code: 'dropped', text: 'no_owner' });
    expect(queries.claim).not.toHaveBeenCalled();
    expect(dispatch.send).not.toHaveBeenCalled();
    expect(push.notifyAdmins).not.toHaveBeenCalled();
  });
});
