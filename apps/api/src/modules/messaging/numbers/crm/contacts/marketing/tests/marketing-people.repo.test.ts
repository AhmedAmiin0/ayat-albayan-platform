import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { MarketingPeopleRepo } from '@/modules/messaging/numbers/crm/contacts/marketing/marketing-people.repo';

const GUARDIAN = '7cd38fc9-4035-4375-84f5-8192a3b4c5d6';
const CHILD = '8de490da-5146-4486-9506-92a3b4c5d6e7';

describe('MarketingPeopleRepo.guardianOf', () => {
  it("keeps the guardian's own phones only, never a student's own number", async () => {
    const phones = [
      { phone_e164: '+966500071801', student_id: null },
      { phone_e164: '+966500071802', student_id: CHILD },
    ];
    const fake = fakeDb({ guardians: [{ data: { id: GUARDIAN, phones } }] });
    await expect(new MarketingPeopleRepo(fake.db).guardianOf('login-1')).resolves.toEqual({
      id: GUARDIAN,
      phones: ['+966500071801'],
    });
    expect(fake.argsOf('guardians', 'eq')).toEqual(['profile_id', 'login-1']);
  });

  it('a login without a guardian row: null', async () => {
    const fake = fakeDb({ guardians: [{ data: null }] });
    await expect(new MarketingPeopleRepo(fake.db).guardianOf('login-2')).resolves.toBeNull();
  });
});
