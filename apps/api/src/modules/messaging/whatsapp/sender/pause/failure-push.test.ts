import { describe, expect, it, vi } from 'vitest';
import type { PushService } from '@/common/push/push.service';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { failurePush } from './failure-push';

describe('failurePush', () => {
  it('a failed row of a job (an origin) pushes nothing to the admins', async () => {
    const notifyAdmins = vi.fn();
    const push = { notifyAdmins } as unknown as PushService;
    await failurePush(push, dueMessage({ origin_kind: 'broadcast' }), 's');
    expect(notifyAdmins).not.toHaveBeenCalled();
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
