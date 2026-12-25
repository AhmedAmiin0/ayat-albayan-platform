import type { UserCreate } from '@ab/shared';
import type { Permission } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { errorCode, forbidden } from '@/common/http/errors';
import { ADMIN_ACTOR, row, setupUsers, type Link } from '@/modules/people/users/users.fakes';
import type { Actor } from '@/modules/people/users/users.rules';

// A teacher's staff file follows the teacher's login (docs/81-hr.md §4), so both ways of giving a
// teacher a login ask the rule of the staff file before anything is written.

const PAPERS: Permission = 'staff.papers';
const OFFICE: Actor = {
  id: ADMIN_ACTOR.id,
  permissions: ADMIN_ACTOR.permissions.filter((key) => key !== PAPERS),
};
const NEW_LOGIN: UserCreate = {
  ...{ email: 'new@example.com', full_name: 'علي أحمد', role: 'teacher', credential: 'generate' },
  linked_id: 'tt1',
};
const free = (kind: Link['kind'], id: string): Link => ({
  ...{ kind, id, name: `سجل ${id}`, code: null, profile_id: null },
});
const codeOf = (asked: Promise<unknown>) => asked.then(() => 'ok', errorCode);

function setup() {
  const kit = setupUsers(
    [row('admin1', 'admin'), row('sales1', 'sales')],
    [free('teacher', 'tt1'), free('student', 'ss1')],
  );
  kit.staffFiles.assertMayLink.mockImplementation((held) =>
    held.includes(PAPERS)
      ? Promise.resolve()
      : Promise.reject(forbidden('permission_not_held', { permission: PAPERS })),
  );
  return kit;
}
const loginOf = ({ store }: ReturnType<typeof setup>, id: string) =>
  store.links.find((link) => link.id === id)?.profile_id;

describe('a login for a teacher with a staff file', () => {
  it('a new one is refused without staff.papers, and nothing is written', async () => {
    const kit = setup();
    expect(await codeOf(kit.creator.create(NEW_LOGIN, OFFICE))).toBe('permission_not_held');
    expect(kit.auth.users.size).toBe(0);
    expect([kit.store.rows.length, loginOf(kit, 'tt1')]).toEqual([2, null]);
    expect(kit.audit.record).not.toHaveBeenCalled();
  });

  it('one that is there already is refused too, and keeps its role', async () => {
    const kit = setup();
    const change = { role: 'teacher' as const, linked_id: 'tt1' };
    expect(await codeOf(kit.updater.update('sales1', change, OFFICE))).toBe('permission_not_held');
    expect(kit.store.rows.find(({ id }) => id === 'sales1')?.role).toBe('sales');
    expect(loginOf(kit, 'tt1')).toBeNull();
  });

  it('goes through with staff.papers, by either way', async () => {
    const made = setup();
    expect(await codeOf(made.creator.create(NEW_LOGIN, ADMIN_ACTOR))).toBe('ok');
    const moved = setup();
    const change = { role: 'teacher' as const, linked_id: 'tt1' };
    expect(await codeOf(moved.updater.update('sales1', change, ADMIN_ACTOR))).toBe('ok');
    expect([loginOf(made, 'tt1'), loginOf(moved, 'tt1')]).toEqual(['auth-1', 'sales1']);
  });

  it('asks nothing for a new teacher or for the record of a student', async () => {
    const kit = setup();
    const teacher = { display_name_ar: 'أحمد علي', gender: 'male' as const };
    const { linked_id: _, ...login } = NEW_LOGIN;
    expect(await codeOf(kit.creator.create({ ...login, new_teacher: teacher }, OFFICE))).toBe('ok');
    const student = { role: 'student' as const, linked_id: 'ss1' };
    expect(await codeOf(kit.updater.update('sales1', student, OFFICE))).toBe('ok');
    expect(kit.staffFiles.assertMayLink).not.toHaveBeenCalled();
  });
});
