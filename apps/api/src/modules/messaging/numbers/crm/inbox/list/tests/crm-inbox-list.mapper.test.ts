import { describe, expect, it } from 'vitest';
import type { CrmChatRow } from '@/modules/messaging/numbers/crm/inbox/store';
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
const CHAT: CrmChatRow = {
  display_name: 'أم يوسف',
  last_body: 'هل الحلقة اليوم؟',
  last_direction: 'inbound',
  last_media_mime: null,
  last_template_key: null,
  last_payload: null,
  last_deleted: false,
};
const names = {
  people: new Map<string, string>(),
  chats: new Map<string, CrmChatRow>([[ROW.phone_e164, CHAT]]),
};

describe('toInboxRow', () => {
  it('maps a page row to the list contract', () => {
    expect(toInboxRow(ROW, names)).toMatchObject({
      thread: ROW.phone_e164,
      status: 'pending',
      assignee: null,
      my_unread: 2,
      display_name: 'أم يوسف',
      last_preview: 'هل الحلقة اليوم؟',
    });
  });

  it('a file with no caption, an old-CRM file link or an unknown chat has no preview', () => {
    const file = { ...CHAT, last_body: null, last_media_mime: 'image/jpeg' };
    const at = (chat: CrmChatRow) => ({
      ...names,
      chats: new Map([[ROW.phone_e164, chat]]),
    });
    expect(toInboxRow(ROW, at(file)).last_preview).toBeNull();
    const old = {
      ...file,
      last_body: 'https://crm.example.com/storage/v1/object/public/chat-media/a.jpg',
    };
    expect(toInboxRow(ROW, at(old)).last_preview).toBeNull();
    expect(toInboxRow(ROW, { ...names, chats: new Map() })).toMatchObject({
      display_name: null,
      last_preview: null,
    });
  });

  it('refuses a row the contract does not allow instead of answering it', () => {
    expect(() => toInboxRow({ ...ROW, my_unread: -1 }, names)).toThrow();
  });
});
