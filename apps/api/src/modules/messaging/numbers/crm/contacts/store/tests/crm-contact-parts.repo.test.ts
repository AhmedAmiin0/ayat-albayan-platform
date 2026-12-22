import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CrmContactPartsRepo } from '@/modules/messaging/numbers/crm/contacts/store/crm-contact-parts.repo';

const me = 'a0000000-0000-4000-8000-000000000002';
const C1 = 'c0000000-0000-4000-8000-0000000000c1';
const C2 = 'c0000000-0000-4000-8000-0000000000c2';

describe('CrmContactPartsRepo.ownedByOthers', () => {
  it('reads the chats of the asked contacts held by someone else, in one bounded read', async () => {
    const { db, calls } = fakeDb({ conversations: [{ data: [{ contact_id: C1 }] }] });
    const owned = await new CrmContactPartsRepo(db).ownedByOthers({ ids: [C1, C2], profile: me });
    expect(owned).toEqual(new Set([C1]));
    expect(calls.map((c) => [c.method, ...c.args])).toEqual([
      ['select', 'contact_id'],
      ['in', 'contact_id', [C1, C2]],
      ['neq', 'assignee_id', me],
      ['limit', 40],
    ]);
  });

  it('asks nothing for no ids', async () => {
    const { db, trips } = fakeDb({});
    expect(await new CrmContactPartsRepo(db).ownedByOthers({ ids: [], profile: me })).toEqual(
      new Set(),
    );
    expect(trips).toEqual([]);
  });
});
