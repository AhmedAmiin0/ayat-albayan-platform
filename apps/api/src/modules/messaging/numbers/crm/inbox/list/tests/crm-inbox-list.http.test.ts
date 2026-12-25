import { z } from 'zod';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { OwnNumbers } from '@/modules/messaging/numbers';
import {
  crmInboxApp,
  ID,
  inboxOn,
  PHONE,
  seesEverything,
  USERS,
  type CrmInboxApp,
} from '@/modules/messaging/numbers/crm/inbox/tests/crm-inbox.fakes';

const AT = '2026-12-18T08:00:00.000Z';
const row = {
  conversation_id: ID,
  phone_e164: PHONE,
  channel: 'whatsapp',
  status: 'pending',
  assignee_id: USERS.sales.id,
  assigned_at: AT,
  snoozed_until: null,
  last_message_at: AT,
  my_unread: 3,
};
const chat = (name: string, body = 'متى الحلقة؟') => ({
  display_name: name,
  last_body: body,
  last_direction: 'inbound',
  last_media_mime: null,
  last_template_key: null,
  last_payload: null,
  last_deleted: false,
});
const list = (query: string, token: 'admin' | 'sales' | 'teacher' | 'assistant' = 'admin') => ({
  method: 'GET' as const,
  url: `/crm/inbox/conversations?${query}`,
  token,
});

describe('GET /crm/inbox/conversations', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
    t.inbox.page.mockResolvedValue([row]);
    t.inbox.names.mockResolvedValue(new Map([[USERS.sales.id, 'سارة']]));
    t.inbox.chats.mockResolvedValue(new Map([[PHONE, chat('أم ياسمين')]]));
  });

  it('answers the page with names joined, the server time and no cursor on a short page', async () => {
    const res = await t.call(list('tab=all'));
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      items: [
        {
          conversation_id: ID,
          thread: PHONE,
          channel: 'whatsapp',
          status: 'pending',
          assignee: { id: USERS.sales.id, name: 'سارة' },
          snoozed_until: null,
          last_message_at: AT,
          my_unread: 3,
          display_name: 'أم ياسمين',
          last_preview: 'متى الحلقة؟',
          last_direction: 'inbound',
          last_media_mime: null,
          last_template_key: null,
          last_note: null,
          last_unsupported: false,
        },
      ],
      next_cursor: null,
      server_now: expect.any(String),
    });
    expect(t.inbox.names).toHaveBeenCalledTimes(1);
    expect(t.inbox.chats).toHaveBeenCalledTimes(1);
  });

  it('passes the viewer, the tab, the filters and the own numbers to the page', async () => {
    const own = new Set(['+966500000099']);
    vi.mocked(t.app.get(OwnNumbers).phones).mockResolvedValueOnce(own);
    await t.call(list('tab=mine&status=open&channel=whatsapp&limit=10'));
    expect(t.inbox.page).toHaveBeenCalledWith({
      viewer: USERS.admin.id,
      tab: 'mine',
      status: 'open',
      assignee: null,
      channel: 'whatsapp',
      asRole: null,
      hide: ['+966500000099'],
      after: null,
      limit: 10,
    });
  });

  it('a full page carries a cursor that names no phone, and the next page reads after it', async () => {
    const first = (await t.call(list('tab=all&limit=1'))).json();
    const cursor = z.string().parse(first.next_cursor);
    expect(Buffer.from(cursor, 'base64url').toString()).not.toContain(PHONE);
    t.inbox.phoneOf.mockResolvedValue(PHONE);
    await t.call(list(`tab=all&limit=1&cursor=${cursor}`));
    expect(t.inbox.phoneOf).toHaveBeenCalledWith(ID);
    expect(t.inbox.page).toHaveBeenLastCalledWith(
      expect.objectContaining({ after: { at: AT, phone: PHONE } }),
    );
  });

  it('a cursor this API did not write, or of a chat gone, is 400 invalid_cursor', async () => {
    const res = await t.call(list('tab=all&cursor=bm90LWpzb24'));
    expect([res.statusCode, res.json().code]).toEqual([400, 'invalid_cursor']);
    t.inbox.phoneOf.mockResolvedValue(null);
    const gone = Buffer.from(`${AT}|${ID}`).toString('base64url');
    expect((await t.call(list(`tab=all&cursor=${gone}`))).json().code).toBe('invalid_cursor');
    expect(t.inbox.page).not.toHaveBeenCalled();
  });

  it("a teacher's page: refs, no phone, no owner's name; «محادثات طلابي» is the SQL tab all", async () => {
    t.inbox.chats.mockResolvedValue(new Map([[PHONE, chat(PHONE, `اتصل على ${PHONE}`)]]));
    const res = await t.call(list('tab=students', 'teacher'));
    expect(res.statusCode).toBe(200);
    expect(res.json().items[0].thread).toMatch(/^t_/);
    expect(res.json().items[0].display_name).toBeNull();
    expect(res.json().items[0].last_preview).toBe('اتصل على •••');
    expect(res.json().items[0]).toMatchObject({ assignee: null, held: true });
    expect(res.body).not.toContain('سارة');
    expect(res.body).not.toContain('501234567');
    expect(t.inbox.page).toHaveBeenCalledWith(expect.objectContaining({ tab: 'all' }));
  });

  it.each([
    ["a teacher's filter by a colleague changes nothing", USERS.sales.id, null],
    ["a teacher's filter by herself counts", USERS.teacher.id, USERS.teacher.id],
  ])('%s', async (_name, asked, assignee) => {
    await t.call(list(`tab=students&assignee=${asked}`, 'teacher'));
    expect(t.inbox.page).toHaveBeenCalledWith(expect.objectContaining({ assignee }));
  });

  it('an assistant is 403 and nothing is read', async () => {
    expect((await t.call(list('tab=all', 'assistant'))).statusCode).toBe(403);
    expect(t.inbox.page).not.toHaveBeenCalled();
  });
});
