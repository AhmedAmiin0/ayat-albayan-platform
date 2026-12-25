import { expect, test } from '@playwright/test';
import { as, rolledBack, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { code } from '../../support/people/test-accounts';

// Days off are read and written through the API (migration days_off_through_api, docs/81-hr.md
// §3): its role keeps the table, a client's role has no grant on it. Rolled back; database only.

const DENIED = '42501';
const GRANTS = ['select', 'insert', 'update', 'delete'];

test.describe('days off', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('are read and written through the API only', async () => {
    await rolledBack(async (tx) => {
      for (const grant of GRANTS) {
        const [may] = await tx<Record<string, boolean>[]>`select
          has_table_privilege('anon', 'public.teacher_time_off', ${grant}::text) as anon,
          has_table_privilege('authenticated', 'public.teacher_time_off', ${grant}::text) as client,
          has_table_privilege('service_role', 'public.teacher_time_off', ${grant}::text) as api`;
        expect(may, grant).toEqual({ anon: false, client: false, api: true });
      }
      for (const email of [USERS.teacher.email, USERS.admin.email]) {
        const id = await userId(tx, email);
        const read = () => tx`select 1 from public.teacher_time_off limit 1`;
        expect(await code(tx, () => as(tx, id, read)), email).toBe(DENIED);
      }
    });
  });
});
