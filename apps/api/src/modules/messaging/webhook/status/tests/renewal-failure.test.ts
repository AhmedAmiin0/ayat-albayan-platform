import { describe, expect, it } from 'vitest';
import { RENEWAL_KEYS } from '@/modules/messaging/whatsapp';
import type { StatusEvent } from '@/modules/messaging/webhook/webhook.events';
import { outbound, services } from '@/modules/messaging/webhook/tests/webhook.fakes';

// A renewal that WhatsApp refuses after it was sent: its job follows it up, so the admins get no
// «send it yourself». A refused token or an unpaid account is every message's trouble and rings.

const ADMIN = 'a0000000-0000-4000-8000-000000000001';
const PACKAGE = '5b000000-0000-4000-8000-000000000001';
const dedup_key = `${RENEWAL_KEYS.link}${PACKAGE}`;
const failure = (errorCode: string): StatusEvent => ({
  waMessageId: 'wamid.OUT1',
  status: 'failed',
  at: new Date('2026-10-03T13:00:00Z'),
  errorCode,
  errorText: 'refused',
  conversationId: null,
  pricingCategory: null,
  crm: { conversationId: 'c-1' },
});

async function afterFailure(code: string, row: Parameters<typeof outbound>[0]) {
  const s = services();
  s.queries.outboundByWaId.mockResolvedValue(outbound(row));
  await s.statuses.handle(failure(code));
  return s;
}

describe('StatusService: a renewal message refused after it was sent', () => {
  it.each(Object.values(RENEWAL_KEYS))('%s held back (131049): failed, no push', async (key) => {
    const s = await afterFailure('131049', { dedup_key: `${key}${PACKAGE}` });
    const patch = expect.objectContaining({ status: 'failed', error_code: '131049' });
    expect(s.queries.moveStatus).toHaveBeenCalledWith({ id: 'msg-out-1', from: 'sent', patch });
    expect(s.push.notifyAdmins).not.toHaveBeenCalled();
  });

  it.each([
    ['another message', { dedup_key: `lesson_rating:${PACKAGE}` }],
    ['the same key, sent by a person', { dedup_key, created_by: ADMIN }],
  ])('%s with the same failure still pushes', async (_, row) => {
    const s = await afterFailure('131049', row);
    expect(s.push.notifyAdmins).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['no payment method', '131042'],
    ['a refused token', '190'],
  ])('%s (%s): the admins still hear of it', async (_, code) => {
    const s = await afterFailure(code, { dedup_key });
    const subject = 'msg-out-1:wamid.OUT1';
    const push = expect.objectContaining({ subject });
    expect(s.push.notifyAdmins).toHaveBeenCalledExactlyOnceWith('reminder_failed', push);
  });

  it('Meta’s outage: queued again like any message while tries are left', async () => {
    const s = await afterFailure('131000', { dedup_key });
    const patch = expect.objectContaining({ status: 'queued', error_code: '131000' });
    expect(s.queries.moveStatus).toHaveBeenCalledWith(expect.objectContaining({ patch }));
    expect(s.push.notifyAdmins).not.toHaveBeenCalled();
  });
});
