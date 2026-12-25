import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { staffUser } from '../../support/messaging/crm';
import { onFile, teacher } from '../../support/people/hr';
import { asApi, testLogin } from '../../support/people/hr-records';

// Adding the people who are not on file yet (staff_import, docs/81-hr.md §6). Rolled back.

interface Asked {
  teacher_id?: string;
  profile_id?: string;
}
interface Imported {
  added: string[];
  skipped: { teacher_id: string | null; profile_id: string | null; reason: string }[];
}

const importAll = (tx: Tx, people: Asked[], by: string | null = null): Promise<Imported> =>
  asApi(tx, async () => {
    const [row] = await tx<{ result: Imported }[]>`select public.staff_import(
      ${tx.json(people.map((one) => ({ ...one })))}::jsonb, ${by}) as result`;
    if (!row) throw new Error('nothing answered');
    return row.result;
  });

test.describe('adding the people who are not on file yet', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('adds whom it can, says why not of the others, and goes on', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-import', role: 'teacher' });
      const teacherId = await teacher(tx, { name: 'معلمة تضاف', login });
      const other = await staffUser(tx, { tag: 'hr-import-other', role: 'sales' });
      const family = await staffUser(tx, { tag: 'hr-import-family', role: 'student' });
      const tester = await testLogin(tx, 'hr-import-test');
      const testTeacher = await teacher(tx, { name: 'معلمة تجريبية', login: tester });
      const nobody = crypto.randomUUID();
      const result = await importAll(tx, [
        { teacher_id: teacherId, profile_id: other },
        { profile_id: login },
        { teacher_id: teacherId },
        { profile_id: family },
        { teacher_id: testTeacher },
        { teacher_id: nobody },
        { profile_id: other },
      ]);
      expect(result.skipped.map((one) => one.reason)).toEqual([
        'login_mismatch',
        'already_there',
        'not_found',
        'not_found',
        'not_found',
      ]);
      const unknown = { teacher_id: nobody, profile_id: null, reason: 'not_found' };
      expect(result.skipped[4]).toEqual(unknown);
      const [first = '', second = '', ...more] = result.added;
      expect(more).toEqual([]);
      expect(await onFile(tx, first)).toMatchObject({ teacher: teacherId, login });
      expect(await onFile(tx, second)).toMatchObject({ teacher: null, login: other });
    });
  });

  test('writes one line for each person added, with who added them', async () => {
    await rolledBack(async (tx) => {
      const by = await staffUser(tx, { tag: 'hr-import-by', role: 'admin' });
      const login = await staffUser(tx, { tag: 'hr-import-logged', role: 'sales' });
      const { added } = await importAll(tx, [{ profile_id: login }, { profile_id: login }], by);
      const lines = await tx<{ member: string; action: string; by: string; after: unknown }[]>`
        select entity_id as member, action, actor_id as by, after from public.audit_log
        where entity = 'staff_members' and actor_id = ${by}`;
      expect(added).toHaveLength(1);
      expect([...lines]).toEqual([{ member: added[0], action: 'staff.import', by, after: null }]);
    });
  });
});
