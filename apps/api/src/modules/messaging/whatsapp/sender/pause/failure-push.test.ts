import { describe, expect, it, vi } from 'vitest';
import type { PushService } from '@/common/push/push.service';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { failurePush } from './failure-push';

describe('failurePush', () => {
  it('a failed row of a job (an origin) pushes nothing to the admins', async () => {
    const notifyAdmins = vi.fn();
    const push = { notifyAdmins } as unknown as PushService;
    const row = dueMessage({ origin_kind: 'broadcast' });
    await failurePush(push, row, `${row.id}:1`);
    expect(notifyAdmins).not.toHaveBeenCalled();
  });

  it("a number's pause found by a job's row still pushes", async () => {
    const notifyAdmins = vi.fn().mockResolvedValue(undefined);
    const push = { notifyAdmins } as unknown as PushService;
    await failurePush(push, dueMessage({ origin_kind: 'broadcast' }), 'line:notifications:p1');
    expect(notifyAdmins).toHaveBeenCalledTimes(1);
  });

  it('any other failed row pushes as today', async () => {
    const notifyAdmins = vi.fn().mockResolvedValue(undefined);
    const push = { notifyAdmins } as unknown as PushService;
    await failurePush(push, dueMessage(), 's');
    expect(notifyAdmins).toHaveBeenCalledWith(
      'reminder_failed',
      expect.objectContaining({ subject: 's' }),
    );
  });
});
