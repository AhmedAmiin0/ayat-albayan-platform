import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { staffUser } from '../../support/messaging/crm';
import { staff, teacher } from '../../support/people/hr';
import { asApi, testLogin } from '../../support/people/hr-records';

// Who is not on file yet (staff_candidates, docs/81-hr.md §6). Rolled back.

interface Candidate {
  teacher: string | null;
  login: string | null;
  name: string;
  role: string;
  active: boolean;
}

const candidates = (tx: Tx) =>
  asApi(
    tx,
    () => tx<Candidate[]>`
      select teacher_id as teacher, profile_id as login, name, role::text as role, active
      from public.staff_candidates()`,
  );

test.describe('who is not on file yet', () => {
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

  test('gives the last four digits of the number the file will show, or nothing', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-number-both', role: 'teacher' });
      const office = await staffUser(tx, { tag: 'hr-number-login', role: 'sales' });
      await tx`update public.profiles set phone_e164 = '+966500000882' where id = ${office}`;
      await tx`update public.profiles set phone_e164 = '+966500000883' where id = ${login}`;
      const own = { name: 'معلمة لها رقمان', login, phone: '+966500000884' };
      const both = await teacher(tx, own);
      const none = await teacher(tx, { name: 'معلمة بلا رقم' });
      const rows = await asApi(
        tx,
        () => tx<{ id: string; tail: string | null }[]>`
          select coalesce(teacher_id, profile_id) as id, phone_tail as tail
          from public.staff_candidates()
          where coalesce(teacher_id, profile_id) in ${tx([both, office, none])}`,
      );
      const tails = new Map(rows.map(({ id, tail }) => [id, tail]));
      expect([both, office, none].map((id) => tails.get(id))).toEqual(['0884', '0882', null]);
    });
  });
});
