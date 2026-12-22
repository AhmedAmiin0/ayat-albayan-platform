import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CrmContactWritesRepo } from '@/modules/messaging/numbers/crm/contacts/store/crm-contact-writes.repo';

const by = 'a0000000-0000-4000-8000-000000000001';
const C1 = 'c0000000-0000-4000-8000-0000000000c1';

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
