import { describe, expect, it } from 'vitest';
import { toInboxRow } from '@/modules/messaging/numbers/crm/inbox/list/crm-inbox-list.mapper';

const ROW = {
  conversation_id: 'c0000000-0000-4000-8000-0000000000c1',
  phone_e164: '+966501234567',
  channel: 'whatsapp' as const,
  status: 'pending' as const,
  assignee_id: null,
  assigned_at: null,
  snoozed_until: null,
  last_message_at: '2026-12-18T10:00:00.000Z',
  my_unread: 2,
};
const names = { people: new Map<string, string>(), chats: new Map([[ROW.phone_e164, 'أم يوسف']]) };

describe('toInboxRow', () => {
  it('maps a page row to the list contract', () => {
    expect(toInboxRow(ROW, names)).toMatchObject({
      thread: ROW.phone_e164,
      status: 'pending',
      assignee: null,
      my_unread: 2,
      display_name: 'أم يوسف',
    });
  });

  it('refuses a row the contract does not allow instead of answering it', () => {
    expect(() => toInboxRow({ ...ROW, my_unread: -1 }, names)).toThrow();
  });
});
