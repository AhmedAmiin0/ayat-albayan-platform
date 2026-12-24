import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { staffUser } from '../../support/messaging/crm';
import { giveLogin, onFile, refusal, staff, teacher } from '../../support/people/hr';

// A login on file that is a teacher's or becomes one (staff_teacher_fill, staff_teacher_attach,
// docs/81-hr.md §6): the row names both and stays the only one. Rolled back.

test.describe('a login on file and its teacher', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test("a row that names a teacher's login names the teacher too", async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-fill', role: 'teacher' });
      const teacherId = await teacher(tx, { name: 'معلمة لها حساب', login });
      const member = await staff(tx, { login });
      expect(await onFile(tx, member)).toMatchObject({ teacher: teacherId, login });
    });
  });

  test('a login on file that becomes a teacher keeps its one row', async () => {
    await rolledBack(async (tx) => {
      const [made, given] = [
        await staffUser(tx, { tag: 'hr-becomes', role: 'teacher' }),
        await staffUser(tx, { tag: 'hr-is-given', role: 'teacher' }),
      ];
      const first = await staff(tx, { login: made });
      const second = await staff(tx, { login: given });
      const created = await teacher(tx, { name: 'معلمة جديدة', login: made });
      expect(await onFile(tx, first)).toMatchObject({ teacher: created, login: made });
      const older = await teacher(tx, { name: 'معلمة بلا حساب' });
      await giveLogin(tx, { teacher: older, login: given });
      expect(await onFile(tx, second)).toMatchObject({ teacher: older, login: given });
    });
  });

  test('a teacher on a row of their own is not given the login of another row', async () => {
    await rolledBack(async (tx) => {
      const office = await staffUser(tx, { tag: 'hr-not-hers', role: 'sales' });
      const clerk = await staff(tx, { login: office });
      const teacherId = await teacher(tx, { name: 'معلمة على ملفها' });
      const member = await staff(tx, { teacher: teacherId });
      const give = () => giveLogin(tx, { teacher: teacherId, login: office });
      expect(await refusal(tx, give)).toBe('staff_members_profile_id_key');
      expect(await onFile(tx, clerk)).toMatchObject({ teacher: null, login: office });
      expect(await onFile(tx, member)).toMatchObject({ teacher: teacherId, login: null });
    });
  });

  test('a person who has no staff row becomes a teacher as before', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-no-row', role: 'teacher' });
      const create = () => teacher(tx, { name: 'معلمة خارج الملفات', login });
      expect(await refusal(tx, create)).toBe('ok');
    });
  });
});
