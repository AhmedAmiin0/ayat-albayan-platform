import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PushAudienceRepo } from '@/common/push/dispatch/push.audience';

describe('PushAudienceRepo', () => {
  it('reads the enabled profiles among the ids', async () => {
    const { db, argsOf } = fakeDb({ profiles: [{ data: [] }] });
    await new PushAudienceRepo(db).enabledProfiles(['p1']);
    expect(argsOf('profiles', 'in')).toEqual(['id', ['p1']]);
    expect(argsOf('profiles', 'is')).toEqual(['disabled_at', null]);
  });

  it('reads the student logins that are their own contact', async () => {
    const { db, argsOf } = fakeDb({ students: [{ data: [] }] });
    await new PushAudienceRepo(db).selfContactLogins(['s1']);
    expect(argsOf('students', 'eq')).toEqual(['contact_is_self', true]);
  });

  it('reads the enabled profiles of one base role', async () => {
    const { db, argsOf } = fakeDb({ profiles: [{ data: [] }] });
    await new PushAudienceRepo(db).enabledOfRole('sales');
    expect(argsOf('profiles', 'eq')).toEqual(['role', 'sales']);
  });
});
