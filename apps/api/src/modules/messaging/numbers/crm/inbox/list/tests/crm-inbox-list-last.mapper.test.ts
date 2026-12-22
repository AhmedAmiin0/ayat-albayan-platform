import { describe, expect, it } from 'vitest';
import type { CrmChatRow } from '@/modules/messaging/numbers/crm/inbox/store';
import { toInboxRow } from '@/modules/messaging/numbers/crm/inbox/list/crm-inbox-list.mapper';

const PHONE = '+966500000001';
const ROW = {
  conversation_id: 'c0000000-0000-4000-8000-0000000000c1',
  phone_e164: PHONE,
  channel: 'whatsapp' as const,
  status: 'open' as const,
  assignee_id: null,
  assigned_at: null,
  snoozed_until: null,
  last_message_at: '2026-12-18T10:00:00.000Z',
  my_unread: 0,
};
const TEXT: CrmChatRow = {
  display_name: 'ولي أمر',
  last_body: 'السلام عليكم',
  last_direction: 'inbound',
  last_media_mime: null,
  last_template_key: null,
  last_payload: null,
  last_deleted: false,
};
const OLD_LINK = 'https://crm.example.com/storage/v1/object/public/chat-media/a.ogg';
const AD = { type: 'errors', referral: { welcome_message: { text: 'أهلًا بك في الأكاديمية' } } };

const lastOf = (chat: Partial<CrmChatRow>) => {
  const row = toInboxRow(ROW, {
    people: new Map(),
    chats: new Map([[PHONE, { ...TEXT, ...chat }]]),
  });
  const { last_preview, last_direction, last_media_mime, last_template_key } = row;
  return { last_preview, last_direction, last_media_mime, last_template_key, ...noted(row) };
};
const noted = (row: ReturnType<typeof toInboxRow>) => ({
  last_note: row.last_note,
  last_unsupported: row.last_unsupported,
});
const facts = (over: object) => ({
  last_preview: null,
  last_direction: 'inbound',
  last_media_mime: null,
  last_template_key: null,
  last_note: null,
  last_unsupported: false,
  ...over,
});

describe('toInboxRow: the facts of the last message, worded by the client', () => {
  it.each([
    ['a text', {}, { last_preview: 'السلام عليكم' }],
    [
      'a photo with its caption',
      { last_body: 'الواجب', last_media_mime: 'image/jpeg' },
      { last_preview: 'الواجب', last_media_mime: 'image/jpeg' },
    ],
    [
      'a voice note',
      { last_body: null, last_media_mime: 'audio/ogg' },
      { last_media_mime: 'audio/ogg' },
    ],
    [
      'a sticker',
      { last_body: null, last_media_mime: 'image/webp' },
      { last_media_mime: 'image/webp' },
    ],
    [
      'a file',
      { last_body: null, last_media_mime: 'application/pdf' },
      { last_media_mime: 'application/pdf' },
    ],
    [
      'a template we sent',
      { last_body: null, last_direction: 'outbound', last_template_key: 'lesson_reminder' },
      { last_direction: 'outbound', last_template_key: 'lesson_reminder' },
    ],
    [
      'an imported old-CRM file: the label, never its link',
      { last_body: OLD_LINK, last_media_mime: 'audio/ogg' },
      { last_media_mime: 'audio/ogg' },
    ],
    [
      'Meta’s unsupported: its content never arrived',
      { last_body: null, last_payload: { type: 'unsupported' } },
      { last_unsupported: true },
    ],
  ] as const)('%s', (_kind, chat, want) => {
    expect(lastOf(chat)).toEqual(facts(want));
  });

  it('a deleted message is a note: its text, file and template never leave the server', () => {
    const chat = { last_body: 'نص محذوف', last_media_mime: 'image/jpeg', last_deleted: true };
    expect(lastOf(chat)).toEqual(facts({ last_note: 'deleted' }));
  });

  it('the ad’s welcome is a note carrying the ad’s own text', () => {
    expect(lastOf({ last_body: null, last_payload: AD })).toEqual(
      facts({ last_note: 'ad_welcome', last_preview: 'أهلًا بك في الأكاديمية' }),
    );
  });

  it('our message the API cannot read is the unsupported note, written by us', () => {
    const chat: Partial<CrmChatRow> = {
      last_body: null,
      last_direction: 'outbound',
      last_payload: { type: 'unsupported' },
    };
    expect(lastOf(chat)).toEqual(facts({ last_note: 'unsupported', last_direction: 'outbound' }));
  });

  it('an unsupported payload on a message with text is not Meta’s unsupported', () => {
    expect(lastOf({ last_payload: { type: 'unsupported' } }).last_unsupported).toBe(false);
  });

  it('a chat with no thread row sends no facts: the client says «other»', () => {
    const row = toInboxRow(ROW, { people: new Map(), chats: new Map() });
    expect(row.last_preview).toBeNull();
    expect(row).not.toHaveProperty('last_media_mime');
  });
});
