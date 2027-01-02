import { afterEach, describe, expect, it, vi } from 'vitest';
import { RENEWAL_KEYS } from '@/modules/messaging/whatsapp';
import { StatusService } from '@/modules/messaging/webhook/status/webhook.status.service';
import { outbound } from '@/modules/messaging/webhook/tests/webhook.fakes';
import { webhookApp } from '@/modules/messaging/webhook/tests/test-app';

// POST /webhooks/wacrm: a refusal that overtakes the CRM's answer to our send is not lost.

let ctx: Awaited<ReturnType<typeof webhookApp>> | undefined;
afterEach(async () => {
  await ctx?.app.close();
  ctx = undefined;
});

const PACKAGE = '5b000000-0000-4000-8000-000000000001';
const failed = JSON.stringify({
  id: 'd-early',
  event: 'message.status_updated',
  occurred_at: '2026-10-25T08:00:00.000Z',
  account_id: 'acct',
  data: {
    whatsapp_message_id: 'wamid.crm-1',
    conversation_id: 'crm-conv',
    status: 'failed',
    error_code: 131049,
    error_title: 'not delivered',
  },
});

describe('POST /webhooks/wacrm: a failure before the message id is stored', () => {
  it('answers 200 before the second look, which then fails the row without an admin push', async () => {
    ctx = await webhookApp();
    const { queries, push } = ctx;
    let open = (): void => undefined;
    const pause = new Promise<void>((done) => {
      open = done;
    });
    ctx.app.get(StatusService).wait = () => pause;
    expect((await ctx.postWacrm(failed)).statusCode).toBe(200);
    expect(queries.outboundByWaId).toHaveBeenCalledTimes(1);
    const sent = outbound({ status: 'sent', dedup_key: `${RENEWAL_KEYS.link}${PACKAGE}` });
    queries.outboundByWaId.mockResolvedValue(sent);
    open();
    await vi.waitFor(() => expect(queries.moveStatus).toHaveBeenCalledTimes(1));
    const patch = expect.objectContaining({ status: 'failed', error_code: '131049' });
    expect(queries.moveStatus).toHaveBeenCalledWith(expect.objectContaining({ patch }));
    expect(push.notifyAdmins).not.toHaveBeenCalled();
  });
});
