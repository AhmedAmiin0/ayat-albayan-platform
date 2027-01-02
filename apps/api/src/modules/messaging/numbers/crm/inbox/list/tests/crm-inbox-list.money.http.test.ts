import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmInboxApp,
  ID,
  inboxOn,
  PHONE,
  seesEverything,
  type CrmInboxApp,
} from '@/modules/messaging/numbers/crm/inbox/tests/crm-inbox.fakes';

const ROW = {
  ...{ conversation_id: ID, phone_e164: PHONE, channel: 'whatsapp', status: 'pending' },
  ...{ assignee_id: null, assigned_at: null, snoozed_until: null, my_unread: 0 },
  last_message_at: '2026-12-18T08:00:00.000Z',
};
const list = (query: string, token: 'admin' | 'teacher' = 'admin') => ({
  method: 'GET' as const,
  url: `/crm/inbox/conversations?${query}`,
  token,
});
const ADDRESS = `https://api.example.test/pay/${'k'.repeat(43)}`;

describe('GET /crm/inbox/conversations: a last line about a payment', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
    t.inbox.page.mockResolvedValue([ROW]);
    t.inbox.names.mockResolvedValue(new Map());
  });

  it.each([
    ['a payment link somebody typed', `رابط دفع باقة ريم: 120 ر.س ${ADDRESS}`, null],
    ['the relayed renewal', '[academy_package_renewal_link_v1]\nريم\n8 حلقات\n120 ر.س', null],
    ['the renewal template', 'ريم 120 ر.س', 'academy_package_renewal_link_v1'],
  ])('%s is no teacher’s to read, nor in a preview as one', async (_name, body, key) => {
    const last = {
      ...{ display_name: 'أم ريم', last_body: body, last_template_key: key },
      ...{ last_direction: 'outbound', last_media_mime: null, last_payload: null },
      last_deleted: false,
    };
    t.inbox.chats.mockResolvedValue(new Map([[PHONE, last]]));
    for (const asked of [list('tab=students', 'teacher'), list('tab=students&as=teacher')]) {
      const res = await t.call(asked);
      expect(res.json().items[0]).toMatchObject({ last_preview: null, last_template_key: key });
      expect(res.body).not.toContain('120');
    }
    expect((await t.call(list('tab=all'))).json().items[0].last_preview).toBe(body);
  });
});
