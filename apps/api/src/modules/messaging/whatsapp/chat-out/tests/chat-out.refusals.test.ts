import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOUR, input, world } from './chat-out.fakes';

const direct = vi.hoisted(() => ({ value: true }));
vi.mock('@/modules/messaging/whatsapp/drivers/driver-caps', () => ({
  promisesOnce: () => direct.value,
}));

afterEach(() => {
  direct.value = true;
});

describe('queueChatMessage refusals', () => {
  it('a free text more than 24 hours after the person wrote: window_closed, nothing written', async () => {
    const w = world({ lastInboundMsAgo: 25 * HOUR });
    w.repo.idOf.mockRejectedValue(new Error('none'));
    await expect(w.service.queue(input())).resolves.toEqual({
      ok: false,
      refusal: 'window_closed',
    });
    expect(w.repo.queue).not.toHaveBeenCalled();
  });

  it('the window is per number: wrote to notifications an hour ago, a chat text is refused', async () => {
    const w = world({ inbound: { notifications: HOUR } });
    w.repo.idOf.mockRejectedValue(new Error('none'));
    await expect(w.service.queue(input())).resolves.toEqual({
      ok: false,
      refusal: 'window_closed',
    });
    expect(w.repo.lastInboundAt).toHaveBeenCalledWith(expect.any(String), 'chat');
    const notifications = input({ sender: { line: 'notifications' } });
    await expect(w.service.queue(notifications)).resolves.toMatchObject({ ok: true });
  });

  it('a person who never wrote: window_closed for a text, a template still goes', async () => {
    const w = world({ lastInboundMsAgo: null });
    w.repo.idOf.mockRejectedValue(new Error('none'));
    await expect(w.service.queue(input())).resolves.toMatchObject({ refusal: 'window_closed' });
    const t = input({ content: { kind: 'template', key: 'slots', params: {} } });
    await expect(w.service.queue(t)).resolves.toMatchObject({ ok: true });
  });

  it('a marketing template to a stopped person: opted_out', async () => {
    const w = world({ allowed: false });
    w.repo.idOf.mockRejectedValue(new Error('none'));
    const t = input({ content: { kind: 'template', key: 'offer', params: {} } });
    await expect(w.service.queue(t)).resolves.toEqual({ ok: false, refusal: 'opted_out' });
  });

  it('a utility template never asks the stop list', async () => {
    const w = world({ allowed: false });
    await w.service.queue(input({ content: { kind: 'template', key: 'slots', params: {} } }));
    expect(w.marketing.allowed).not.toHaveBeenCalled();
  });

  it('a template not approved: template_not_ready', async () => {
    const w = world();
    w.repo.idOf.mockRejectedValue(new Error('none'));
    const t = input({ content: { kind: 'template', key: 'draft', params: {} } });
    await expect(w.service.queue(t)).resolves.toEqual({ ok: false, refusal: 'template_not_ready' });
  });

  it('a contact without a WhatsApp phone: no_number', async () => {
    const w = world({ phone: null });
    await expect(w.service.queue(input())).resolves.toEqual({ ok: false, refusal: 'no_number' });
  });

  it('a line whose driver cannot promise «once»: number_not_direct', async () => {
    direct.value = false;
    const w = world();
    w.repo.idOf.mockRejectedValue(new Error('none'));
    await expect(w.service.queue(input())).resolves.toEqual({
      ok: false,
      refusal: 'number_not_direct',
    });
  });
});
