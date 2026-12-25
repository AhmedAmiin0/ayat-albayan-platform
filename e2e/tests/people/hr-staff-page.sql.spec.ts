import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { staffUser } from '../../support/messaging/crm';
import { department, joins, leads, ownStaff, staff, teacher } from '../../support/people/hr';
import { contract, namesOf, staffPage } from '../../support/people/hr-records';

// The page of the staff list (staff_page, docs/81-hr.md §4, §6): order, keyset, search and cuts.
// Which day it is: hr-staff-days.sql.spec.ts. Rolled back.

const NOW = '2026-12-22T09:00:00Z';

const people = (tx: Tx, ...names: string[]) =>
  names.reduce<Promise<string[]>>(
    async (made, name) => [...(await made), await ownStaff(tx, name)],
    Promise.resolve([]),
  );

test.describe('the staff list', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('pages by name with one row more than asked, and two of one name are both met', async () => {
    await rolledBack(async (tx) => {
      const ids = await people(tx, 'هالة', 'أحمد', 'بدر', 'بدر', 'احمد');
      const first = await staffPage(tx, { ids, now: NOW, limit: 2 });
      expect(first.map((row) => row.name_key)).toEqual(['احمد', 'احمد', 'بدر']);
      const seen: string[] = [];
      let after: { name: string; id: string } | undefined;
      for (let page = 0; page < 4; page += 1) {
        const cursor = after ? { after } : {};
        const shown = (await staffPage(tx, { ids, now: NOW, limit: 2, ...cursor })).slice(0, 2);
        seen.push(...shown.map((row) => row.id));
        const last = shown.at(-1);
        if (last) after = { name: last.name_key, id: last.id };
      }
      expect(seen).toHaveLength(5);
      expect(new Set(seen)).toEqual(new Set(ids));
    });
  });

  test('finds a name whatever its hamza, taa or tashkeel, a part of it, and digits', async () => {
    await rolledBack(async (tx) => {
      const ids = await people(tx, 'فاطمة إبراهيم', 'سارة 100%');
      const [first = ''] = ids;
      await tx`update public.staff_members set own_phone_e164 = '+966500000771'
        where id = ${first}`;
      const found = (search: string, digits?: string) =>
        namesOf(tx, { ids, now: NOW, search, ...(digits ? { digits } : {}) });
      expect(await found('فَاطِمه ابراهيم')).toEqual(['فاطمة إبراهيم']);
      expect(await found('براه')).toEqual(['فاطمة إبراهيم']);
      expect(await found('0%')).toEqual(['سارة 100%']);
      expect(await found('_')).toEqual([]);
      expect(await found('0500000771', '500000771')).toEqual(['فاطمة إبراهيم']);
      expect(await found('0500000771')).toEqual([]);
    });
  });

  test('cuts to a department, to nobody’s department and to the people of one leader', async () => {
    await rolledBack(async (tx) => {
      const ids = await people(tx, 'المسؤولة', 'في القسم', 'بمسؤول آخر', 'بلا قسم');
      const [head = '', inside = '', other = ''] = ids;
      const team = await department(tx, 'قسم القائمة', head);
      await joins(tx, { member: head, department: team });
      await joins(tx, { member: inside, department: team });
      await joins(tx, { member: other, department: team });
      await leads(tx, { member: other, by: inside });
      const ask = { ids, now: NOW };
      expect(await namesOf(tx, { ...ask, department: team })).toHaveLength(3);
      expect(await namesOf(tx, { ...ask, noDepartment: true })).toEqual(['بلا قسم']);
      expect(await namesOf(tx, { ...ask, leader: head })).toEqual(['في القسم']);
      expect(await namesOf(tx, { ...ask, leader: inside })).toEqual(['بمسؤول آخر']);
      const [row] = await staffPage(tx, { ...ask, search: 'المسؤولة' });
      expect(row).toMatchObject({ leader: null });
    });
  });

  test('says who a person is: the teacher, the login or the row, with the role', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-list-sales', role: 'sales' });
      const ids = [
        await staff(tx, { teacher: await teacher(tx, { name: 'معلمة القائمة' }) }),
        await staff(tx, { login }),
        await ownStaff(tx, 'محاسب بلا حساب'),
      ];
      const rows = await staffPage(tx, { ids, now: NOW });
      expect(rows.map(({ name, role }) => [name, role]).toSorted()).toEqual(
        [
          ['معلمة القائمة', 'teacher'],
          ['hr-list-sales', 'sales'],
          ['محاسب بلا حساب', null],
        ].toSorted(),
      );
    });
  });

  test('shows the contract that holds today and no other', async () => {
    await rolledBack(async (tx) => {
      const ids = await people(tx, 'عقدان', 'بين عقدين');
      const [one = '', two = ''] = ids;
      await contract(tx, {
        member: one,
        from: '2026-01-01',
        until: '2026-12-21',
        paidBy: 'lesson',
      });
      await contract(tx, { member: one, from: '2026-12-22', paidBy: 'month' });
      await contract(tx, { member: two, from: '2027-01-01' });
      const rows = await staffPage(tx, { ids, now: NOW });
      expect(rows.map(({ name, contract: kind, paid_by }) => [name, kind, paid_by])).toEqual([
        ['بين عقدين', null, null],
        ['عقدان', 'open', 'month'],
      ]);
    });
  });
});
