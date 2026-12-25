import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { staffUser } from '../../support/messaging/crm';
import { onFile, staff, teacher } from '../../support/people/hr';
import { asApi } from '../../support/people/hr-records';

// Who is not on file yet, and adding them (staff_candidates, staff_import, docs/81-hr.md §6).
// Rolled back.

interface Asked {
  teacher_id?: string;
  profile_id?: string;
}
interface Imported {
  added: string[];
  skipped: { teacher_id: string | null; profile_id: string | null; reason: string }[];
}

interface Candidate {
  teacher: string | null;
  login: string | null;
  name: string;
  role: string;
  active: boolean;
}

const importAll = (tx: Tx, people: Asked[], by: string | null = null): Promise<Imported> =>
  asApi(tx, async () => {
    const [row] = await tx<{ result: Imported }[]>`select public.staff_import(
      ${tx.json(people.map((one) => ({ ...one })))}::jsonb, ${by}) as result`;
    if (!row) throw new Error('nothing answered');
    return row.result;
  });

const candidates = (tx: Tx) =>
  asApi(
    tx,
    () => tx<Candidate[]>`
      select teacher_id as teacher, profile_id as login, name, role::text as role, active
      from public.staff_candidates()`,
  );

const testLogin = async (tx: Tx, tag: string): Promise<string> => {
  const login = await staffUser(tx, { tag, role: 'teacher' });
  await tx`update public.profiles set is_test = true where id = ${login}`;
  return login;
};

test.describe('people who are not on file yet', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('lists a teacher with a login once, and neither a family nor a test account', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-both', role: 'teacher' });
      const both = await teacher(tx, { name: 'معلمة بحساب', login });
      const plain = await teacher(tx, { name: 'معلمة بلا حساب' });
      const office = await staffUser(tx, { tag: 'hr-office-new', role: 'assistant' });
      const family = await staffUser(tx, { tag: 'hr-family', role: 'guardian' });
      const tester = await testLogin(tx, 'hr-tester');
      const testTeacher = await teacher(tx, { name: 'معلمة تجريبية', login: tester });
      const onRow = await teacher(tx, { name: 'معلمة على ملفها' });
      await staff(tx, { teacher: onRow });
      const all = await candidates(tx);
      expect(all.filter((one) => one.login === login || one.teacher === both)).toEqual([
        { teacher: both, login, name: 'معلمة بحساب', role: 'teacher', active: true },
      ]);
      expect(all).toContainEqual({
        teacher: plain,
        login: null,
        name: 'معلمة بلا حساب',
        role: 'teacher',
        active: true,
      });
      expect(all).toContainEqual({
        teacher: null,
        login: office,
        name: 'hr-office-new',
        role: 'assistant',
        active: true,
      });
      const listed = all.flatMap((one) => [one.teacher, one.login]);
      for (const id of [family, tester, testTeacher, onRow]) expect(listed).not.toContain(id);
    });
  });

  test('lists a teacher who left and a login that is switched off as not active', async () => {
    await rolledBack(async (tx) => {
      const left = await teacher(tx, { name: 'معلمة تركت العمل' });
      await tx`update public.teachers set status = 'inactive' where id = ${left}`;
      const off = await staffUser(tx, { tag: 'hr-login-off', role: 'sales' });
      const login = await staffUser(tx, { tag: 'hr-both-off', role: 'teacher' });
      const both = await teacher(tx, { name: 'معلمة أُوقف حسابها', login });
      await tx`update public.profiles set disabled_at = now() where id in (${off}, ${login})`;
      const all = await candidates(tx);
      const activeOf = (id: string) =>
        all.filter((one) => [one.teacher, one.login].includes(id)).map((one) => one.active);
      expect([left, off, both].map(activeOf)).toEqual([[false], [false], [false]]);
    });
  });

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
      expect(result.skipped[4]).toEqual({
        teacher_id: nobody,
        profile_id: null,
        reason: 'not_found',
      });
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
