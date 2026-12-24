import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { staffUser } from '../../support/messaging/crm';
import { loginOf, refusal, staff, teacher } from '../../support/people/hr';

// One staff row per person (staff_members_one_person, docs/81-hr.md §3), whichever side is
// written: the staff row, or the teacher who gets a login later. Rolled back.

const TAKEN = 'staff_login_taken';

const giveLogin = (tx: Tx, input: { teacher: string; login: string | null }) =>
  tx`update public.teachers set profile_id = ${input.login} where id = ${input.teacher}`;

test.describe('one staff row per person', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test("a teacher's row takes that teacher's login or none", async () => {
    await rolledBack(async (tx) => {
      const own = await staffUser(tx, { tag: 'hr-own', role: 'teacher' });
      const foreign = await staffUser(tx, { tag: 'hr-foreign', role: 'sales' });
      const teacherId = await teacher(tx, { name: 'معلمة تجربة', login: own });
      const add = (login?: string) => refusal(tx, () => staff(tx, { teacher: teacherId, login }));
      expect(await add(foreign)).toBe('staff_login_not_the_teachers');
      expect(await add(own)).toBe('ok');
      expect(await add()).toBe('staff_members_teacher_id_key');
    });
  });

  test('a login already reached through a teacher gets no second row, and the reverse', async () => {
    await rolledBack(async (tx) => {
      const first = await staffUser(tx, { tag: 'hr-first', role: 'teacher' });
      const second = await staffUser(tx, { tag: 'hr-second', role: 'teacher' });
      await staff(tx, { teacher: await teacher(tx, { name: 'معلمة أولى', login: first }) });
      expect(await refusal(tx, () => staff(tx, { login: first }))).toBe(TAKEN);
      await staff(tx, { login: second });
      const later = await teacher(tx, { name: 'معلمة ثانية', login: second });
      expect(await refusal(tx, () => staff(tx, { teacher: later }))).toBe(TAKEN);
    });
  });

  test('a teacher who later gets a login of another row is refused', async () => {
    await rolledBack(async (tx) => {
      const office = await staffUser(tx, { tag: 'hr-office', role: 'sales' });
      const free = await staffUser(tx, { tag: 'hr-free', role: 'teacher' });
      const teacherId = await teacher(tx, { name: 'معلمة بلا حساب' });
      await staff(tx, { login: office });
      const member = await staff(tx, { teacher: teacherId });
      const give = (login: string) =>
        refusal(tx, () => giveLogin(tx, { teacher: teacherId, login }));
      expect(await give(office)).toBe(TAKEN);
      expect(await give(free)).toBe('ok');
      expect(await loginOf(tx, member)).toBeNull();
    });
  });

  test("the row's copy of the login follows the teacher's", async () => {
    await rolledBack(async (tx) => {
      const old = await staffUser(tx, { tag: 'hr-old', role: 'teacher' });
      const next = await staffUser(tx, { tag: 'hr-next', role: 'teacher' });
      const teacherId = await teacher(tx, { name: 'معلمة تجربة', login: old });
      const member = await staff(tx, { teacher: teacherId, login: old });
      await giveLogin(tx, { teacher: teacherId, login: next });
      expect(await loginOf(tx, member)).toBe(next);
      await giveLogin(tx, { teacher: teacherId, login: null });
      expect(await loginOf(tx, member)).toBeNull();
    });
  });

  test('a teacher with no staff row changes login as before', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-plain', role: 'teacher' });
      const teacherId = await teacher(tx, { name: 'معلمة خارج الملفات' });
      const give = () => giveLogin(tx, { teacher: teacherId, login });
      expect(await refusal(tx, give)).toBe('ok');
    });
  });
});
