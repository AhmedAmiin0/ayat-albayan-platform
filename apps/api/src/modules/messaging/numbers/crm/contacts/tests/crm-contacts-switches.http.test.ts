import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { OwnNumbers } from '@/modules/messaging/numbers';
import { crmContactsApp, switches, type CrmContactsApp } from './crm-contacts.fakes';
import { C1, chat, record, seen } from './crm-contacts.rows';

const INBOX = { method: 'GET', url: '/crm/inbox/conversations?tab=all' } as const;
const LIST = { method: 'GET', url: '/crm/contacts' } as const;
const ONE = { method: 'GET', url: `/crm/contacts/${C1}` } as const;
const NOTE = { id: C1, body: 'x', author_id: C1, created_at: '2026-12-20T08:00:00.000Z' };

// docs/77-crm-contacts-plan «Two independent switches»: all four combinations.
describe('the contacts and inbox switches are independent', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp({ withInbox: true });
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(t.app.get(OwnNumbers), 'phones').mockResolvedValue(new Set());
    t.contacts.visible.mockResolvedValue([seen(C1)]);
    t.contacts.contact.mockResolvedValue(record(C1));
    t.parts.chats.mockResolvedValue([chat('open')]);
    t.parts.notes.mockResolvedValue([NOTE]);
  });

  const codes = async () => [(await t.call(INBOX)).statusCode, (await t.call(LIST)).statusCode];

  it('both off: neither answers', async () => {
    switches(t, { contacts: false, inbox: false });
    expect(await codes()).toEqual([404, 404]);
  });

  it('inbox on, contacts off: the inbox answers exactly as before, contacts 404', async () => {
    switches(t, { contacts: false, inbox: true });
    const res = await t.call(INBOX);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ items: [], next_cursor: null, server_now: expect.any(String) });
    expect(t.inbox.page).toHaveBeenCalledTimes(1);
    const off = await t.call(LIST);
    expect([off.statusCode, off.json().code]).toEqual([404, 'crm_section_off']);
    expect(t.contacts.visible).not.toHaveBeenCalled();
  });

  it('contacts on, inbox off: contacts work, notes and status are null', async () => {
    switches(t, { contacts: true, inbox: false });
    expect(await codes()).toEqual([404, 200]);
    const res = await t.call(ONE);
    expect(res.json()).toMatchObject({ notes: null, chats: [{ status: null }] });
  });

  it('both on: both answer, and the contact shows its notes and chat status', async () => {
    switches(t, { contacts: true, inbox: true });
    expect(await codes()).toEqual([200, 200]);
    const res = await t.call(ONE);
    expect(res.json()).toMatchObject({ notes: [{ body: 'x' }], chats: [{ status: 'open' }] });
  });
});
