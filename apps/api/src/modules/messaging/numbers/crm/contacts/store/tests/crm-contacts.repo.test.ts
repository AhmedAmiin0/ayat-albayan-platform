import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CrmContactsRepo } from '@/modules/messaging/numbers/crm/contacts/store/crm-contacts.repo';

const P1 = 'a0000000-0000-4000-8000-000000000001';

describe('CrmContactsRepo.people', () => {
  it('reads enabled admins and salespeople by name, explicit columns, bounded', async () => {
    const { db, calls } = fakeDb({ profiles: [{ data: [{ id: P1, full_name: 'مدير' }] }] });
    expect(await new CrmContactsRepo(db).people()).toEqual([{ id: P1, full_name: 'مدير' }]);
    expect(calls.map((c) => [c.method, ...c.args])).toEqual([
      ['select', 'id, full_name'],
      ['in', 'role', ['admin', 'sales']],
      ['is', 'disabled_at', null],
      ['order', 'full_name'],
      ['order', 'id'],
      ['limit', 500],
    ]);
  });
});
