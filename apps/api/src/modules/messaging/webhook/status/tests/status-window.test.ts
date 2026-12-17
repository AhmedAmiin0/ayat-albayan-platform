import { describe, expect, it } from 'vitest';
import { deliveryPatch } from '@/modules/messaging/webhook/status/status-retry';
import { outbound, services } from '@/modules/messaging/webhook/tests/webhook.fakes';
import type { StatusEvent } from '@/modules/messaging/webhook/webhook.events';

// Meta accepted a staff text, then failed it because the 24 h window was closed (131047): it
// enters the same hold as a send WhatsApp refused at once (sender/window).

const AT = new Date('2026-12-14T05:01:30Z');
const closed = (over: Partial<StatusEvent> = {}): StatusEvent => ({
  waMessageId: 'wamid.1',
  status: 'failed',
  at: AT,
  errorCode: '131047',
  errorText: 'Re-engagement message',
  conversationId: null,
  pricingCategory: null,
  ...over,
});
const staffText = outbound({
  template_key: null,
  body: 'السلام عليكم',
  line: 'chat',
  created_by: 's0000000-0000-4000-8000-000000000001',
});
const HELD = {
  status: 'queued',
  error_code: 'awaiting_reply',
  error_text: null,
  expires_at: null,
  next_attempt_at: AT.toISOString(),
};

describe('deliveryPatch on a window refusal', () => {
  it('a staff text on the chat line: queued AWAITING_REPLY, due now for the hold', () => {
    expect(deliveryPatch(staffText, closed())).toEqual(HELD);
  });

  it('Meta 470 (the older window code) holds it too', () => {
    expect(deliveryPatch(staffText, closed({ errorCode: '470' }))).toEqual(HELD);
  });

  it('a released text refused again restarts from its hold, not its old deadline', () => {
    const released = { ...staffText, expires_at: '2026-12-20T00:00:00+00:00' };
    expect(deliveryPatch(released, closed())).toEqual(HELD);
  });

  it.each([
    ['a template', { template_key: 'lesson_reminder' }],
    ['a job row', { created_by: null }],
    ['a teacher text', { sent_by_teacher_id: 't1' }],
    ['the notifications line', { line: 'notifications' as const }],
    ['no line', { line: null }],
    ['a reaction', { interactive_payload: { type: 'reaction', emoji: '👍' } }],
    ['a message sent outside the app', { attempts: 0 }],
  ])('%s fails as before', (_name, over) => {
    const row = { ...staffText, ...over };
    expect(deliveryPatch(row, closed())).toMatchObject({ status: 'failed', error_code: '131047' });
  });

  it('another code on a staff text fails as before', () => {
    const undeliverable = deliveryPatch(staffText, closed({ errorCode: '131026' }));
    expect(undeliverable).toMatchObject({ status: 'failed', error_code: '131026' });
  });

  it('a read row is never moved', () => {
    expect(deliveryPatch({ ...staffText, status: 'read' }, closed())).toBeNull();
  });

  it('StatusService writes the hold and pushes no failure', async () => {
    const s = services();
    s.queries.outboundByWaId.mockResolvedValue(staffText);
    await s.statuses.handle(closed());
    const move = { id: 'msg-out-1', from: 'sent', patch: HELD };
    expect(s.queries.moveStatus).toHaveBeenCalledWith(move);
    expect(s.push.notifyAdmins).not.toHaveBeenCalled();
  });
});
