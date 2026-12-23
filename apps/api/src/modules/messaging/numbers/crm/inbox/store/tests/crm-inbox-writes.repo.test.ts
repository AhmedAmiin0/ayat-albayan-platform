import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import {
  CrmInboxJobsRepo,
  CrmInboxMarksRepo,
  CrmInboxStateRepo,
  CrmNotesRepo,
} from '@/modules/messaging/numbers/crm/inbox/store';

const ID = 'c0000000-0000-4000-8000-000000000001';
const ME = 'a0000000-0000-4000-8000-000000000001';
const AT = '2026-12-18T08:00:00.000Z';

describe('the inbox writes', () => {
  it('claim, assign and status go through their event RPCs', async () => {
    const f = fakeDb({
      'rpc:crm_inbox_take': [{ data: false }],
      'rpc:crm_inbox_assign': [{ data: true }],
      'rpc:crm_inbox_set_status': [{ data: true }],
    });
    const repo = new CrmInboxStateRepo(f.db);
    expect(await repo.take({ id: ID, profile: ME })).toBe(false);
    expect(await repo.assign({ id: ID, profile: null, by: ME })).toBe(true);
    await repo.setStatus({ id: ID, from: 'open', to: 'snoozed', until: AT });
    expect(f.argsOf('rpc:crm_inbox_set_status', 'rpc')).toEqual([
      { p_conversation: ID, p_from: 'open', p_to: 'snoozed', p_until: AT },
    ]);
    expect(f.calls.some((c) => c.table === 'leads')).toBe(false);
  });

  it('viewers are fresh, of this chat, and never the caller', async () => {
    const f = fakeDb({ profile_presence: [{ data: [{ profile_id: 'p2' }] }] });
    const seen = await new CrmInboxStateRepo(f.db).viewers({ id: ID, since: AT, except: ME });
    expect(seen).toEqual(['p2']);
    expect(f.argsOf('profile_presence', 'gte')).toEqual(['last_seen_at', AT]);
    expect(f.argsOf('profile_presence', 'neq')).toEqual(['profile_id', ME]);
  });

  it("a phone's chat is its one WhatsApp conversation, or none yet", async () => {
    const f = fakeDb({ conversations: [{ data: { id: ID } }, { data: null }] });
    const repo = new CrmInboxStateRepo(f.db);
    expect(await repo.idOf('+966500000001')).toBe(ID);
    expect(f.calls.filter((c) => c.method === 'eq').map((c) => c.args)).toEqual([
      ['channel', 'whatsapp'],
      ['external_id', '+966500000001'],
    ]);
    expect(await repo.idOf('+966500000002')).toBeNull();
  });

  it('the lead owner is only read', async () => {
    const f = fakeDb({ leads: [{ data: { assigned_to: 'p3' } }] });
    expect(await new CrmInboxStateRepo(f.db).leadOwner('+966500000001')).toBe('p3');
    expect(f.calls.filter((c) => c.table === 'leads').map((c) => c.method)).not.toContain('update');
  });

  it('the read mark and the viewing heartbeat are upserts of server times', async () => {
    const f = fakeDb({});
    const marks = new CrmInboxMarksRepo(f.db);
    await marks.read({ profile: ME, id: ID, at: AT });
    await marks.viewing({ profile: ME, id: ID, at: AT });
    expect(f.argsOf('conversation_reads', 'upsert')?.[0]).toEqual({
      profile_id: ME,
      conversation_id: ID,
      last_read_at: AT,
    });
    expect(f.argsOf('profile_presence', 'upsert')?.[0]).toEqual({
      profile_id: ME,
      viewing_id: ID,
      last_seen_at: AT,
    });
  });

  it('a note is added through its RPC; no row back is an error', async () => {
    const f = fakeDb({
      'rpc:crm_inbox_add_note': [{ data: [{ id: 'n1', created_at: AT }] }, { data: [] }],
    });
    const notes = new CrmNotesRepo(f.db);
    const w = { conversationId: ID, authorId: ME, body: 'x', mentions: [] };
    expect(await notes.add(w)).toEqual({ id: 'n1', created_at: AT });
    await expect(notes.add(w)).rejects.toThrow('no row');
  });

  it('the auto-assign queue is one read of at most 50 chats, with each lead owner', async () => {
    const queue = [{ conversation_id: ID, owner_id: ME }];
    const f = fakeDb({ 'rpc:crm_inbox_assign_queue': [{ data: queue }] });
    expect(await new CrmInboxJobsRepo(f.db).unassigned()).toEqual(queue);
    expect(f.argsOf('rpc:crm_inbox_assign_queue', 'rpc')).toEqual([{ p_limit: 50 }]);
    expect(f.trips).toHaveLength(1);
  });

  it('an empty claim batch makes no call', async () => {
    const f = fakeDb({});
    expect(await new CrmInboxJobsRepo(f.db).claimMany([])).toEqual([]);
    expect(f.trips).toEqual([]);
  });
});
