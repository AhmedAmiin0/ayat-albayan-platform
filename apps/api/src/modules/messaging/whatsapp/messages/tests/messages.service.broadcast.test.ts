import { describe, expect, it, vi } from 'vitest';
import type { MessageSender } from '@/modules/messaging/whatsapp/sender/message.sender';
import type { MessageViews } from '@/modules/messaging/whatsapp/messages/message.views';
import { MessagesService } from '@/modules/messaging/whatsapp/messages/messages.service';
import type { MessagesRepo } from '@/modules/messaging/whatsapp/messages/messages.repo';
import { messageRow } from '@/modules/messaging/whatsapp/sender/sender.fakes';

// docs/77-crm-campaigns-plan rule 12: a campaign row may have arrived, so no staff button sends
// it again: retry, «sent manually» and the hand-off are refused as broadcast_row.

const ID = 'b0000000-0000-4000-8000-000000000019';

function service() {
  const row = messageRow({
    id: ID,
    status: 'failed',
    error_code: 'uncertain',
    template_key: 'offer',
    origin_kind: 'broadcast',
    send_lane: 'slow',
  });
  const queries = {
    get: vi.fn().mockResolvedValue(row),
    handOff: vi.fn(),
    requeue: vi.fn(),
    markSentManually: vi.fn(),
  };
  const svc = new MessagesService(
    queries as unknown as MessagesRepo,
    { view: vi.fn() } as unknown as MessageViews,
    { kick: vi.fn() } as unknown as MessageSender,
  );
  return { svc, queries };
}

const refused = { status: 409, response: { code: 'broadcast_row' } };

describe('MessagesService: a campaign row', () => {
  it('is never retried', async () => {
    const { svc, queries } = service();
    await expect(svc.retry(ID, { automaticOn: true })).rejects.toMatchObject(refused);
    expect(queries.requeue).not.toHaveBeenCalled();
  });

  it('is never marked sent by hand nor handed off', async () => {
    const { svc, queries } = service();
    await expect(svc.sentManually(ID)).rejects.toMatchObject(refused);
    await expect(svc.handOff(ID)).rejects.toMatchObject(refused);
    expect(queries.markSentManually).not.toHaveBeenCalled();
    expect(queries.handOff).not.toHaveBeenCalled();
  });
});
