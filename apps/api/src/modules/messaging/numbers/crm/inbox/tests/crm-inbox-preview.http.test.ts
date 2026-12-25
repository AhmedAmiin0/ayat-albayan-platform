import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmInboxApp,
  ID,
  inboxOn,
  PHONE,
  seesEverything,
  USERS,
  type CrmInboxApp,
} from './crm-inbox.fakes';

const ONE = `/crm/inbox/conversations/${ID}`;
const WRITES = [
  { method: 'POST', url: `${ONE}/claim?as=sales` },
  { method: 'POST', url: `${ONE}/read?as=sales` },
  { method: 'POST', url: `${ONE}/viewing?as=teacher` },
  { method: 'POST', url: `${ONE}/status?as=sales`, body: { action: 'close' } },
  { method: 'POST', url: `${ONE}/notes?as=sales`, body: { body: 'x', mentions: [] } },
  { method: 'PUT', url: '/crm/inbox/availability?as=sales', body: { available: false } },
] as const;

describe('«معاينة كـ»: read only', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
  });

  const nothingWritten = () => {
    for (const repo of [
      t.marks,
      { take: t.state.take, assign: t.state.assign, set: t.state.setStatus },
      { add: t.notes.add },
    ])
      for (const fn of Object.values(repo)) expect(fn).not.toHaveBeenCalled();
    expect(t.audit.record).not.toHaveBeenCalled();
  };

  it('the admin reads the list, a chat and its notes as sales or a teacher, and writes nothing', async () => {
    for (const url of [
      '/crm/inbox/conversations?tab=mine&as=sales',
      '/crm/inbox/conversations?tab=students&as=teacher',
      `${ONE}?as=sales`,
      `${ONE}/notes?as=teacher`,
    ]) {
      expect((await t.call({ method: 'GET', url })).statusCode).toBe(200);
    }
    expect(t.inbox.page).toHaveBeenCalledWith(
      expect.objectContaining({ asRole: 'sales', tab: 'mine' }),
    );
    expect(t.inbox.seers).toHaveBeenCalledWith(expect.objectContaining({ asRole: 'teacher' }));
    nothingWritten();
  });

  it('as teacher: thread is a ref, no number, no owner', async () => {
    const AT = '2026-12-18T08:00:00.000Z';
    t.inbox.page.mockResolvedValue([
      {
        ...{ conversation_id: ID, phone_e164: PHONE, channel: 'whatsapp', status: 'open' },
        ...{ assignee_id: USERS.sales.id, assigned_at: AT, snoozed_until: null },
        ...{ last_message_at: AT, my_unread: 0 },
      },
    ]);
    t.inbox.names.mockResolvedValue(new Map([[USERS.sales.id, 'سارة']]));
    const url = '/crm/inbox/conversations?tab=students&as=teacher';
    const res = await t.call({ method: 'GET', url });
    expect(res.json().items[0]).toMatchObject({ assignee: null, held: true });
    expect(res.json().items[0].thread).toMatch(/^t_/);
    expect(res.body).not.toContain('501234567');
    expect(res.body).not.toContain('سارة');
  });

  it.each(WRITES)('$method $url is 403 preview_read_only', async (w) => {
    const res = await t.call({ ...w });
    expect([res.statusCode, res.json().code]).toEqual([403, 'preview_read_only']);
    nothingWritten();
  });

  it('a preview needs inbox.preview_as: sales get 403 preview_not_allowed', async () => {
    const res = await t.call({
      method: 'GET',
      url: '/crm/inbox/conversations?tab=mine&as=teacher',
      token: 'sales',
    });
    expect([res.statusCode, res.json().code]).toEqual([403, 'preview_not_allowed']);
    expect(t.inbox.page).not.toHaveBeenCalled();
  });
});
