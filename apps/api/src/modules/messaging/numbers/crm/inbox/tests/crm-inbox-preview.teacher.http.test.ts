import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { systemResolver } from '@/common/auth/auth.guard';
import {
  crmInboxApp,
  ID,
  inboxOn,
  PHONE,
  seesEverything,
  USERS,
  type CrmInboxApp,
} from './crm-inbox.fakes';

const AT = '2026-12-18T08:00:00.000Z';
const NAMES = new Map([[USERS.sales.id, 'سارة']]);

describe('a teacher whom an admin gave «معاينة كـ» (R-TCH-03)', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp(async (u) => [...(await systemResolver(u)), 'inbox.preview_as']);
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
    t.inbox.names.mockResolvedValue(NAMES);
    t.inbox.page.mockResolvedValue([
      {
        ...{ conversation_id: ID, phone_e164: PHONE, channel: 'whatsapp', status: 'open' },
        ...{ assignee_id: USERS.sales.id, assigned_at: AT, snoozed_until: null },
        ...{ last_message_at: AT, my_unread: 0 },
      },
    ]);
    t.state.leadOwner.mockResolvedValue(USERS.sales.id);
    t.state.viewers.mockResolvedValue([USERS.sales.id]);
  });

  const list = '/crm/inbox/conversations?tab=mine&as=sales';
  const chat = `/crm/inbox/conversations/${ID}?as=sales`;

  it('as sales she still reads no number and no owner, in the list and in a chat', async () => {
    const rows = await t.call({ method: 'GET', url: list, token: 'teacher' });
    const one = await t.call({ method: 'GET', url: chat, token: 'teacher' });
    expect([rows.statusCode, one.statusCode]).toEqual([200, 200]);
    expect(rows.json().items[0].thread).toMatch(/^t_/);
    expect(rows.json().items[0]).toMatchObject({ assignee: null, held: true });
    expect(one.json()).toMatchObject({ assignee: null, viewers: [], lead_owner: null });
    for (const { body } of [rows, one]) expect(body).not.toMatch(/501234567|سارة/);
  });

  it('an admin who previews as sales reads what sales read', async () => {
    const owner = { id: USERS.sales.id, name: 'سارة' };
    const rows = await t.call({ method: 'GET', url: list });
    expect(rows.json().items[0]).toMatchObject({ thread: PHONE, assignee: owner });
    const one = await t.call({ method: 'GET', url: chat });
    expect(one.json()).toMatchObject({ viewers: [owner], lead_owner: owner });
  });
});
