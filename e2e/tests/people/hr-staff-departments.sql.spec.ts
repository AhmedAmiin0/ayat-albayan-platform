import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { department, joins, ownStaff, refusal } from '../../support/people/hr';
import { asApi, endedOn } from '../../support/people/hr-records';

// The departments of the settings page (staff_departments_read, docs/81-hr.md §6). Rolled back.

const NOON = '2026-12-22T09:00:00Z';

interface Department {
  id: string;
  name: string;
  active: boolean;
  leader_id: string | null;
  people: number;
  face_ids: string[];
}
interface Departments {
  items: Department[];
  without: number;
}

const read = (tx: Tx, faces = 6): Promise<Departments> =>
  asApi(tx, async () => {
    const [row] = await tx<{ all: Departments }[]>`
      select public.staff_departments_read(${NOON}, 'Asia/Riyadh', ${faces}) as all`;
    if (!row) throw new Error('nothing answered');
    return row.all;
  });

const inDepartment = async (tx: Tx, input: { name: string; department: string }) => {
  const member = await ownStaff(tx, input.name);
  await joins(tx, { member, department: input.department });
  return member;
};

test.describe('the departments', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('counts who still works in each and names the first of them', async () => {
    await rolledBack(async (tx) => {
      const leader = await ownStaff(tx, 'مسؤولة القسم');
      const id = await department(tx, 'قسم للعد', leader);
      const second = await inDepartment(tx, { name: 'بسمة', department: id });
      const first = await inDepartment(tx, { name: 'أمل', department: id });
      await inDepartment(tx, { name: 'تالا', department: id });
      const gone = await inDepartment(tx, { name: 'أروى', department: id });
      await endedOn(tx, { member: gone, day: '2026-12-21' });
      const { items } = await read(tx, 2);
      const [shown] = items.filter((one) => one.id === id);
      expect(shown).toMatchObject({ leader_id: leader, people: 3, face_ids: [first, second] });
    });
  });

  test('keeps an empty and a switched-off one', async () => {
    await rolledBack(async (tx) => {
      const id = await department(tx, 'قسم مغلق');
      await tx`update public.staff_departments set active = false where id = ${id}`;
      const { items } = await read(tx);
      const [shown] = items.filter((one) => one.id === id);
      expect(shown).toMatchObject({ active: false, people: 0, face_ids: [], leader_id: null });
    });
  });

  test('counts as without one only who still works and is in none', async () => {
    await rolledBack(async (tx) => {
      const id = await department(tx, 'قسم للمقارنة');
      const before = await read(tx);
      await ownStaff(tx, 'بلا قسم');
      const gone = await ownStaff(tx, 'بلا قسم وانتهى عملها');
      await endedOn(tx, { member: gone, day: '2026-12-21' });
      await inDepartment(tx, { name: 'لها قسم', department: id });
      expect((await read(tx)).without - before.without).toBe(1);
    });
  });

  test('keeps its leader: an empty file is deleted only once somebody else leads', async () => {
    await rolledBack(async (tx) => {
      const leader = await ownStaff(tx, 'مسؤولة بلا بيانات');
      const next = await ownStaff(tx, 'المسؤولة بعدها');
      const id = await department(tx, 'قسم له مسؤولة', leader);
      const remove = () => tx`delete from public.staff_members where id = ${leader}`;
      const leaderNow = async () => {
        const { items } = await read(tx);
        return items.find((one) => one.id === id)?.leader_id;
      };
      expect(await refusal(tx, () => asApi(tx, remove))).toBe('staff_departments_leader_id_fkey');
      expect(await leaderNow()).toBe(leader);
      await tx`update public.staff_departments set leader_id = ${next} where id = ${id}`;
      expect(await refusal(tx, remove)).toBe('ok');
      expect(await leaderNow()).toBe(next);
    });
  });

  test('takes a name once, whatever its spaces', async () => {
    await rolledBack(async (tx) => {
      await department(tx, 'قسم التجربة');
      expect(await refusal(tx, () => department(tx, 'قسم  التجربة'))).toBe(
        'staff_departments_name_key',
      );
    });
  });
});
