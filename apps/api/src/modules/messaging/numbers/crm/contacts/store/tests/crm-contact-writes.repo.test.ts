import { describe, expect, it } from 'vitest';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CrmContactWritesRepo } from '@/modules/messaging/numbers/crm/contacts/store/crm-contact-writes.repo';

const by = 'a0000000-0000-4000-8000-000000000001';
const C1 = 'c0000000-0000-4000-8000-0000000000c1';
const PHONE = '+966500000101';
const taken = {
  error: {
    code: '23505',
    message: 'duplicate key value violates unique constraint "contact_handles_channel_handle_key"',
  },
};

describe('CrmContactWritesRepo', () => {
  it('a bulk write with no seen id makes no call at all', async () => {
    const { db, trips } = fakeDb({});
    const repo = new CrmContactWritesRepo(db);
    expect(await repo.tag({ ids: [], tag: 't', by })).toEqual([]);
    expect(await repo.untag({ ids: [], tag: 't', by })).toEqual([]);
    expect(await repo.assign({ ids: [], to: null, by, onlyUnassigned: false })).toEqual(new Set());
    expect(trips).toEqual([]);
  });

  it('assigns every chat through crm_contacts_assign and never writes leads', async () => {
    const { db, calls } = fakeDb({ 'rpc:crm_contacts_assign': [{ data: [C1, C1] }] });
    const repo = new CrmContactWritesRepo(db);
    const changed = await repo.assign({ ids: [C1], to: by, by, onlyUnassigned: true });
    expect(changed).toEqual(new Set([C1]));
    expect(calls).toEqual([
      {
        table: 'rpc:crm_contacts_assign',
        method: 'rpc',
        args: [{ p_contacts: [C1], p_assignee: by, p_by: by, p_only_unassigned: true }],
      },
    ]);
  });

  it('creates with its handles in one call; a handle taken in a race is 409 handle_taken', async () => {
    const handles = [{ channel: 'instagram' as const, handle: 'some.one' }];
    const input = { name: null, phone: null, by, owner: null, handles };
    const { db, calls } = fakeDb({ 'rpc:crm_contacts_create': [{ data: C1 }, taken] });
    const repo = new CrmContactWritesRepo(db);
    expect(await repo.create(input)).toBe(C1);
    expect(calls[0]?.args).toEqual([
      { p_name: null, p_phone: null, p_by: by, p_assignee: null, p_handles: handles },
    ]);
    const { status, body } = await answerOfRejection(repo.create(input));
    expect([status, body]).toEqual([409, expect.objectContaining({ code: 'handle_taken' })]);
  });

  it('a number is taken by a contact, a teacher or the academy itself (its own number)', async () => {
    const none = { data: [] };
    const { db, calls } = fakeDb({
      contact_identities: [none, { data: [{ contact_id: C1 }] }, none, none],
      teachers: [{ data: [{ id: C1 }] }, none, none, none],
      wa_numbers: [none, none, { data: [{ id: C1 }] }, none],
    });
    const repo = new CrmContactWritesRepo(db);
    expect(await repo.phoneTaken(PHONE)).toBe(true);
    expect(await repo.phoneTaken(PHONE)).toBe(true);
    expect(await repo.phoneTaken(PHONE)).toBe(true);
    expect(await repo.phoneTaken(PHONE)).toBe(false);
    expect(calls.filter((c) => c.table === 'wa_numbers').slice(0, 3)).toEqual([
      { table: 'wa_numbers', method: 'select', args: ['id'] },
      { table: 'wa_numbers', method: 'eq', args: ['display_phone_e164', PHONE] },
      { table: 'wa_numbers', method: 'limit', args: [1] },
    ]);
    expect(calls.filter((c) => c.table === 'teachers').slice(0, 3)).toEqual([
      { table: 'teachers', method: 'select', args: ['id'] },
      { table: 'teachers', method: 'eq', args: ['phone_e164', PHONE] },
      { table: 'teachers', method: 'limit', args: [1] },
    ]);
  });

  it('finds who holds the asked handles only, by channel and handle', async () => {
    const data = [
      { contact_id: C1, channel: 'instagram', handle: 'a' },
      { contact_id: C1, channel: 'messenger', handle: 'a' },
    ];
    const repo = new CrmContactWritesRepo(fakeDb({ contact_handles: [{ data }] }).db);
    expect(await repo.handleOwners([{ channel: 'instagram', handle: 'a' }])).toEqual([
      { channel: 'instagram', handle: 'a', contact_id: C1 },
    ]);
    expect(await repo.handleOwners([])).toEqual([]);
  });
});
