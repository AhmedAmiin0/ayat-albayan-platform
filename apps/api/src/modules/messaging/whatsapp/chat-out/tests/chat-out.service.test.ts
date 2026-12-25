import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOUR, input, PHONE, world } from './chat-out.fakes';

const direct = vi.hoisted(() => ({ value: true }));
vi.mock('@/modules/messaging/whatsapp/drivers/driver-caps', () => ({
  promisesOnce: () => direct.value,
}));

afterEach(() => {
  direct.value = true;
});

describe('queueChatMessage', () => {
  it('queues a text inside the window: a new id, created_by empty, origin and lane kept', async () => {
    const w = world();
    const out = await w.service.queue(input());
    expect(out).toEqual({ ok: true, messageId: expect.any(String), already: false });
    const [row] = w.repo.queue.mock.calls[0] as unknown as [Record<string, unknown>];
    expect(row).toMatchObject({
      created_by: null,
      send_lane: 'slow',
      origin_kind: 'automation',
      body: 'السلام عليكم',
      dedup_key: 'automation:run-1:step-1',
      line: 'chat',
      phone_e164: PHONE,
    });
  });

  it('the same dedup key again: the same row, already', async () => {
    const w = world({ queued: 0 });
    await expect(w.service.queue(input())).resolves.toEqual({
      ok: true,
      messageId: 'existing-id',
      already: true,
    });
  });

  it('a refused call whose key was queued before answers that row', async () => {
    const w = world({ lastInboundMsAgo: 25 * HOUR });
    await expect(w.service.queue(input())).resolves.toEqual({
      ok: true,
      messageId: 'existing-id',
      already: true,
    });
  });

  it('more than 3 buttons is refused by the contract', async () => {
    const w = world();
    const content = { kind: 'buttons' as const, body: 'اختر', buttons: ['1', '2', '3', '4'] };
    await expect(w.service.queue(input({ content }))).rejects.toThrow();
  });
});
