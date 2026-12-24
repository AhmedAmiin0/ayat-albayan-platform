import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { staffUser } from '../../support/messaging/crm';
import { onFile, staff, teacher } from '../../support/people/hr';

// A deleted teacher or login leaves the person on file (docs/81-hr.md §6): the last link gone, the
// row carries the name and phone itself. Every phone here is invented. Rolled back.

const PHONE = '+966500000871';

const deleteTeacher = (tx: Tx, id: string) => tx`delete from public.teachers where id = ${id}`;
const deleteLogin = (tx: Tx, id: string) => tx`delete from auth.users where id = ${id}`;

test.describe('a person whose teacher or login is deleted', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a deleted teacher: the name and phone stay, or the login while there is one', async () => {
    await rolledBack(async (tx) => {
      const plain = await teacher(tx, { name: 'معلمة بلا حساب', phone: PHONE });
      const alone = await staff(tx, { teacher: plain });
      await deleteTeacher(tx, plain);
      const gone = { teacher: null, login: null };
      expect(await onFile(tx, alone)).toEqual({ ...gone, name: 'معلمة بلا حساب', phone: PHONE });

      const login = await staffUser(tx, { tag: 'hr-kept-login', role: 'teacher' });
      const linked = await teacher(tx, { name: 'معلمة بحساب', login });
      const member = await staff(tx, { teacher: linked });
      await deleteTeacher(tx, linked);
      expect(await onFile(tx, member)).toEqual({ ...gone, login, name: null, phone: null });
      await deleteLogin(tx, login);
      expect(await onFile(tx, member)).toEqual({ ...gone, name: 'hr-kept-login', phone: null });
    });
  });

  test('a deleted login: the name and phone stay, or the teacher while there is one', async () => {
    await rolledBack(async (tx) => {
      const office = await staffUser(tx, { tag: 'hr-gone-office', role: 'sales' });
      await tx`update public.profiles set phone_e164 = ${PHONE} where id = ${office}`;
      const clerk = await staff(tx, { login: office });
      await deleteLogin(tx, office);
      const gone = { teacher: null, login: null };
      expect(await onFile(tx, clerk)).toEqual({ ...gone, name: 'hr-gone-office', phone: PHONE });

      const login = await staffUser(tx, { tag: 'hr-gone-teacher', role: 'teacher' });
      const teacherId = await teacher(tx, { name: 'معلمة تجربة', login });
      const member = await staff(tx, { teacher: teacherId });
      await deleteLogin(tx, login);
      expect(await onFile(tx, member)).toEqual({
        ...gone,
        teacher: teacherId,
        name: null,
        phone: null,
      });
    });
  });

  test('a name the row could not hold never stops the deletion', async () => {
    await rolledBack(async (tx) => {
      const kept = async (name: string) => {
        const id = await teacher(tx, { name });
        const member = await staff(tx, { teacher: id });
        await deleteTeacher(tx, id);
        return (await onFile(tx, member)).name;
      };
      expect(await kept('م'.repeat(150))).toBe('م'.repeat(120));
      expect(await kept('  ')).toBe('-');
    });
  });

  test('a staff row is a link of the login, so it does not hold the login back', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-linked', role: 'sales' });
      await staff(tx, { login });
      const refs = await tx`select ref_table, ref_column, kind
        from public.user_references(${login})`;
      const link = { ref_table: 'staff_members', ref_column: 'profile_id', kind: 'link' };
      expect(refs).toContainEqual(link);
    });
  });
});
