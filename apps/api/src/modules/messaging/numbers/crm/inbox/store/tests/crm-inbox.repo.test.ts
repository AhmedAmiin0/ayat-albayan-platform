import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CrmInboxRepo } from '@/modules/messaging/numbers/crm/inbox/store';

const ID = 'c0000000-0000-4000-8000-000000000001';
const ASK = {
  viewer: 'a0000000-0000-4000-8000-000000000001',
  tab: 'all' as const,
  status: null,
  assignee: null,
  channel: null,
  asRole: null,
  hide: ['+966500000009'],
  after: { at: '2026-12-18T08:00:00.000Z', phone: '+966500000001' },
  limit: 50,
};

const CHAT = {
  display_name: null,
  last_body: 'السلام عليكم',
  last_direction: 'inbound',
  last_media_mime: null,
  last_template_key: null,
};
const NO_LAST = { last_payload: null, last_deleted: false };

describe('CrmInboxRepo', () => {
  it('asks crm_inbox_page with every argument, null for none', async () => {
    const f = fakeDb({ 'rpc:crm_inbox_page': [{ data: [] }] });
    await new CrmInboxRepo(f.db).page({ ...ASK, after: null });
    expect(f.argsOf('rpc:crm_inbox_page', 'rpc')).toEqual([
      {
        p_viewer: ASK.viewer,
        p_tab: 'all',
        p_status: null,
        p_assignee: null,
        p_channel: null,
        p_as_role: null,
        p_hide: ['+966500000009'],
        p_after_at: null,
        p_after_phone: null,
        p_limit: 50,
      },
    ]);
  });

  it('passes the keyset of the previous page', async () => {
    const f = fakeDb({ 'rpc:crm_inbox_page': [{ data: [] }] });
    await new CrmInboxRepo(f.db).page(ASK);
    expect(f.argsOf('rpc:crm_inbox_page', 'rpc')).toEqual([
      expect.objectContaining({ p_after_at: ASK.after.at, p_after_phone: ASK.after.phone }),
    ]);
  });

  it('seers come back as a set', async () => {
    const f = fakeDb({ 'rpc:crm_inbox_seers': [{ data: [ASK.viewer] }] });
    const seen = await new CrmInboxRepo(f.db).seers({
      id: ID,
      profiles: [ASK.viewer],
      asRole: null,
    });
    expect(seen.has(ASK.viewer)).toBe(true);
  });

  it('names and display names are one read each; none asked, no read', async () => {
    const f = fakeDb({
      profiles: [{ data: [{ id: 'p1', full_name: 'سارة' }] }],
      v_threads: [{ data: [{ phone_e164: '+966500000001', last_message_id: null, ...CHAT }] }],
    });
    const repo = new CrmInboxRepo(f.db);
    expect(await repo.names(['p1', 'p1'])).toEqual(new Map([['p1', 'سارة']]));
    expect(await repo.chats(['+966500000001'])).toEqual(
      new Map([['+966500000001', { ...CHAT, ...NO_LAST }]]),
    );
    expect(f.argsOf('v_threads', 'select')).toEqual([
      'phone_e164, display_name, last_body, last_direction, last_media_mime, last_template_key, last_message_id',
    ]);
    expect(await repo.names([])).toEqual(new Map());
    expect(f.trips).toEqual(['profiles', 'v_threads']);
  });

  it("a cursor's chat is read by id, null when it is gone", async () => {
    const f = fakeDb({
      conversations: [{ data: { external_id: '+966500000001' } }, { data: null }],
    });
    const repo = new CrmInboxRepo(f.db);
    expect(await repo.phoneOf(ID)).toBe('+966500000001');
    expect(await repo.phoneOf(ID)).toBeNull();
  });

  it('staff keeps only enabled admins, salespeople and teachers', async () => {
    const f = fakeDb({ profiles: [{ data: [{ id: 'p1' }] }] });
    expect(await new CrmInboxRepo(f.db).staff(['p1', 'g1'])).toEqual(new Set(['p1']));
    expect(f.argsOf('profiles', 'is')).toEqual(['disabled_at', null]);
  });
});
