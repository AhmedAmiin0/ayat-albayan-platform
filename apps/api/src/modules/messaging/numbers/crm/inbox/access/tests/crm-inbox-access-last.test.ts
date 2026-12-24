import { systemPermissionsOf } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { CrmInboxAccess } from '@/modules/messaging/numbers/crm/inbox/access';
import { toInboxRow } from '@/modules/messaging/numbers/crm/inbox/list/crm-inbox-list.mapper';
import type { CrmChatRow, CrmInboxRepo } from '@/modules/messaging/numbers/crm/inbox/store';

const PHONE = '+966500000001';
const PAGE_ROW = {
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
const CHAT: CrmChatRow = {
  display_name: null,
  last_body: 'اتصل على 0500000001',
  last_direction: 'outbound',
  last_media_mime: 'image/jpeg',
  last_template_key: 'reminder_0500000001',
  last_payload: null,
  last_deleted: false,
};
const userOf = (role: 'admin' | 'sales' | 'teacher'): AuthUser => ({
  id: 'u1',
  email: null,
  role,
  permissions: systemPermissionsOf(role),
});
const access = new CrmInboxAccess(
  {} as unknown as CrmInboxRepo,
  new ThreadRefs('crm-inbox-test-secret-0123456789'),
);
const shown = (role: 'admin' | 'sales' | 'teacher', chat: CrmChatRow) =>
  access.row(
    access.viewer(userOf(role)),
    toInboxRow(PAGE_ROW, { people: new Map(), chats: new Map([[PHONE, chat]]) }),
  );

describe('the last message facts per role', () => {
  it('admin and sales get every fact as the server read it', () => {
    for (const role of ['admin', 'sales'] as const)
      expect(shown(role, CHAT)).toMatchObject({
        thread: PHONE,
        last_preview: CHAT.last_body,
        last_direction: 'outbound',
        last_media_mime: 'image/jpeg',
        last_template_key: CHAT.last_template_key,
      });
  });

  it('a teacher gets the facts with every number masked, as the preview is', () => {
    const out = shown('teacher', CHAT);
    expect(out).toMatchObject({
      last_preview: 'اتصل على •••',
      last_direction: 'outbound',
      last_media_mime: 'image/jpeg',
      last_template_key: 'reminder_•••',
      last_note: null,
      last_unsupported: false,
    });
    expect(JSON.stringify(out)).not.toContain('500000001');
  });

  it('no role reads a deleted message’s text, file or template', () => {
    const gone = { ...CHAT, last_body: 'نص سري', last_deleted: true };
    for (const role of ['admin', 'sales', 'teacher'] as const) {
      const out = shown(role, gone);
      expect(out).toMatchObject({ last_note: 'deleted', last_preview: null });
      expect(out).toMatchObject({ last_media_mime: null, last_template_key: null });
      expect(JSON.stringify(out)).not.toContain('نص سري');
    }
  });
});
