import { expect, test } from '@playwright/test';
import { as, rolledBack, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { asApi } from '../../support/people/hr-records';
import { giveLogin, onFile, refusal, staff, teacher } from '../../support/people/hr';

// One staff row per person (staff_members_one_person, docs/83-hr.md §6), whichever side is
// written: the staff row, or the teacher who gets a login later. Rolled back.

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
      expect(await add(foreign)).toBe('login_mismatch');
      expect(await add(own)).toBe('ok');
      expect(await add()).toBe('staff_members_teacher_id_key');
    });
  });

  test('a login already reached through a teacher gets no second row, and the reverse', async () => {
    await rolledBack(async (tx) => {
      const first = await staffUser(tx, { tag: 'hr-first', role: 'teacher' });
      const second = await staffUser(tx, { tag: 'hr-second', role: 'teacher' });
      const member = await staff(tx, {
        teacher: await teacher(tx, { name: 'معلمة أولى', login: first }),
      });
      const again = () => staff(tx, { login: first });
      expect(await refusal(tx, again)).toBe('staff_members_teacher_id_key');
      await tx`update public.staff_members set profile_id = null where id = ${member}`;
      expect(await refusal(tx, again)).toBe('staff_members_teacher_id_key');
      await staff(tx, { login: second });
      const later = await teacher(tx, { name: 'معلمة ثانية', login: second });
      const asTeacher = () => staff(tx, { teacher: later });
      expect(await refusal(tx, asTeacher)).toBe('staff_members_teacher_id_key');
    });
  });

  test('the first login of a teacher already on file is copied to the row', async () => {
    await rolledBack(async (tx) => {
      const office = await staffUser(tx, { tag: 'hr-office', role: 'sales' });
      const free = await staffUser(tx, { tag: 'hr-free', role: 'teacher' });
      const teacherId = await teacher(tx, { name: 'معلمة بلا حساب' });
      await staff(tx, { login: office });
      const member = await staff(tx, { teacher: teacherId });
      expect(await onFile(tx, member)).toMatchObject({ teacher: teacherId, login: null });
      const give = (login: string) =>
        refusal(tx, () => giveLogin(tx, { teacher: teacherId, login }));
      expect(await give(office)).toBe('staff_members_profile_id_key');
      expect(await give(free)).toBe('ok');
      expect(await onFile(tx, member)).toMatchObject({ teacher: teacherId, login: free });
    });
  });

  test("the row's login follows a change and a removal on the teacher", async () => {
    await rolledBack(async (tx) => {
      const old = await staffUser(tx, { tag: 'hr-old', role: 'teacher' });
      const next = await staffUser(tx, { tag: 'hr-next', role: 'teacher' });
      const teacherId = await teacher(tx, { name: 'معلمة تجربة', login: old });
      const member = await staff(tx, { teacher: teacherId });
      expect(await onFile(tx, member)).toMatchObject({ login: old });
      await giveLogin(tx, { teacher: teacherId, login: next });
      expect(await onFile(tx, member)).toMatchObject({ login: next });
      await giveLogin(tx, { teacher: teacherId, login: null });
      expect(await onFile(tx, member)).toEqual({
        teacher: teacherId,
        login: null,
        name: null,
        phone: null,
      });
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

  // The API asks for staff.papers before it writes these; an admin's own session has no such check.
  test('a client session changes no login and no number of somebody on file', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const login = await staffUser(tx, { tag: 'hr-signs-in', role: 'teacher' });
      const other = await staffUser(tx, { tag: 'hr-other', role: 'teacher' });
      const filed = await teacher(tx, { name: 'معلمة لها ملف', login });
      const free = await teacher(tx, { name: 'معلمة خارج الملفات' });
      await staff(tx, { teacher: filed });
      const asAdmin = (q: () => Promise<unknown>) => refusal(tx, () => as(tx, admin, q));
      const call = (id: string, phone: string) => () =>
        tx`update public.teachers set phone_e164 = ${phone} where id = ${id}`;
      const callLogin = () =>
        tx`update public.profiles set phone_e164 = '+201099990001' where id = ${login}`;
      const refused = 'staff_sign_in_through_api';
      expect(await asAdmin(() => giveLogin(tx, { teacher: filed, login: other }))).toBe(refused);
      expect(await asAdmin(call(filed, '+201099990002'))).toBe(refused);
      expect(await asAdmin(callLogin)).toBe(refused);
      expect(await refusal(tx, callLogin)).toBe('ok');
      expect(await asAdmin(call(free, '+201099990003'))).toBe('ok');
    });
  });

  test('a client session adds, links and deletes nobody on file; the api does', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const login = await staffUser(tx, { tag: 'hr-filed', role: 'teacher' });
      const second = await staffUser(tx, { tag: 'hr-filed-too', role: 'teacher' });
      const other = await staffUser(tx, { tag: 'hr-plain-login', role: 'teacher' });
      await staff(tx, { login });
      await staff(tx, { login: second });
      const filed = await teacher(tx, { name: 'معلمة لها ملف' });
      await staff(tx, { teacher: filed });
      const free = await teacher(tx, { name: 'معلمة خارج الملفات' });
      const writes: (() => Promise<unknown>)[] = [
        () => teacher(tx, { name: 'معلمة جديدة', login }),
        () => giveLogin(tx, { teacher: free, login: second }),
        () => tx`delete from public.teachers where id = ${filed}`,
      ];
      for (const write of writes)
        expect(await refusal(tx, () => as(tx, admin, write))).toBe('staff_sign_in_through_api');
      for (const write of writes) expect(await refusal(tx, () => asApi(tx, write))).toBe('ok');
      const nobodyOnFile = () => teacher(tx, { name: 'معلمة بحساب آخر', login: other });
      expect(await refusal(tx, () => as(tx, admin, nobodyOnFile))).toBe('ok');
    });
  });
});
